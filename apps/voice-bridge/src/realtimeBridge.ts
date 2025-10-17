import WebSocket, { RawData } from "ws";
import axios from "axios";
import { decodeMuLaw, resamplePCM } from "./audio.js";
import { logger } from "./logger.js";

interface BridgeConfig {
  leadId: string;
  scriptId?: string | null;
  callSid?: string;
  nextApiUrl: string;
  apiKey: string;
}

interface CallConfig {
  prompt: string;
  voice: string;
  model: string;
}

export class RealtimeBridge {
  private readonly twilioSocket: WebSocket;
  private openAISocket?: WebSocket;
  private config?: CallConfig;
  private transcript: string[] = [];
  private summary?: string;
  private sentiment?: number;
  private streamSid?: string;
  private isReady = false;
  private closing = false;

  constructor(private readonly twilioConn: WebSocket, private readonly bridgeConfig: BridgeConfig) {
    this.twilioSocket = twilioConn;
  }

  async start() {
    try {
      this.config = await this.fetchCallConfig();
      await this.connectToOpenAI();
      this.attachTwilioHandlers();
      logger.info({ leadId: this.bridgeConfig.leadId }, "Bridge ready");
    } catch (error) {
      logger.error({ err: error }, "Failed to start bridge");
      this.twilioSocket.close(1011, "bridge_error");
    }
  }

  private async fetchCallConfig(): Promise<CallConfig> {
    const response = await axios.get<CallConfig>(`${this.bridgeConfig.nextApiUrl}/api/realtime/call-config`, {
      params: {
        leadId: this.bridgeConfig.leadId,
        scriptId: this.bridgeConfig.scriptId ?? undefined,
      },
      headers: {
        Authorization: `Bearer ${this.bridgeConfig.apiKey}`,
      },
    });
    return response.data;
  }

  private async connectToOpenAI() {
    if (!this.config) throw new Error("Call config missing");

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY not configured");
    }

    this.openAISocket = new WebSocket(
      `wss://api.openai.com/v1/realtime?model=${encodeURIComponent(this.config.model)}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "OpenAI-Beta": "realtime=v1",
        },
      }
    );

    this.openAISocket.on("open", () => {
      logger.info({ leadId: this.bridgeConfig.leadId }, "Connected to OpenAI Realtime");
      const sessionUpdate = {
        type: "session.update",
        session: {
          instructions: this.config?.prompt,
          voice: this.config?.voice,
          input_audio_format: { type: "pcm16", sample_rate: 24000 },
          output_audio_format: { type: "mulaw", sample_rate: 8000 },
        },
      };
      this.openAISocket?.send(JSON.stringify(sessionUpdate));
      this.isReady = true;
    });

    this.openAISocket.on("message", (data: RawData) => {
      this.handleOpenAIMessage(data.toString());
    });

    this.openAISocket.on("error", (err) => {
      logger.error({ err }, "OpenAI realtime error");
    });

    this.openAISocket.on("close", () => {
      logger.info({ leadId: this.bridgeConfig.leadId }, "OpenAI realtime closed");
      this.flushAndClose();
    });
  }

  private attachTwilioHandlers() {
    this.twilioSocket.on("message", (data) => {
      try {
        const event = JSON.parse(data.toString());
        this.handleTwilioEvent(event);
      } catch (error) {
        logger.error({ err: error }, "Failed to parse Twilio event");
      }
    });

    this.twilioSocket.on("close", () => {
      logger.info({ leadId: this.bridgeConfig.leadId }, "Twilio stream closed");
      this.flushAndClose();
    });
  }

  private handleTwilioEvent(event: any) {
    switch (event.event) {
      case "start":
        this.streamSid = event.start.streamSid;
        logger.info({ leadId: this.bridgeConfig.leadId, streamSid: this.streamSid }, "Twilio stream started");
        this.sendResponseCreate();
        break;
      case "media":
        this.processMedia(event.media.payload);
        break;
      case "stop":
        logger.info({ leadId: this.bridgeConfig.leadId }, "Twilio stream stopped");
        this.flushAndClose();
        break;
      default:
        break;
    }
  }

  private processMedia(base64: string) {
    if (!this.isReady || !this.openAISocket || this.openAISocket.readyState !== WebSocket.OPEN) {
      return;
    }
    const pcm = decodeMuLaw(base64);
    const resampled = resamplePCM(pcm, 8000, 24000);
    const audioBuffer = Buffer.from(resampled.buffer, resampled.byteOffset, resampled.byteLength);
    const payload = audioBuffer.toString("base64");

    const appendEvent = {
      type: "input_audio_buffer.append",
      audio: payload,
      audio_format: { type: "pcm16", sample_rate: 24000 },
    };
    this.openAISocket.send(JSON.stringify(appendEvent));
    this.openAISocket.send(JSON.stringify({ type: "input_audio_buffer.commit" }));
  }

  private handleOpenAIMessage(message: string) {
    try {
      const event = JSON.parse(message);
      switch (event.type) {
        case "response.output_text.delta":
          if (event.delta?.content) {
            const text = event.delta.content.map((chunk: any) => chunk.text ?? "").join(" ").trim();
            if (text) {
              this.transcript.push(text);
            }
          }
          break;
        case "response.completed":
          if (event.response?.output_text) {
            const text = event.response.output_text.map((chunk: any) => chunk.text ?? "").join(" ").trim();
            if (text) {
              this.summary = text;
            }
          }
          break;
        case "response.output_audio.delta":
          if (!this.streamSid || !event.delta?.audio) return;
          this.forwardAudioToTwilio(event.delta.audio);
          break;
        case "response.error":
          logger.error({ event }, "Realtime response error");
          break;
        default:
          break;
      }
    } catch (error) {
      logger.error({ err: error }, "Failed to parse OpenAI event");
    }
  }

  private forwardAudioToTwilio(base64Audio: string) {
    if (!this.streamSid) return;
    const payload = {
      event: "media",
      streamSid: this.streamSid,
      media: {
        payload: base64Audio,
      },
    };
    this.twilioSocket.send(JSON.stringify(payload));
  }

  private sendResponseCreate() {
    if (!this.openAISocket || this.openAISocket.readyState !== WebSocket.OPEN) return;
    const event = {
      type: "response.create",
      response: {
        modalities: ["audio", "text"],
        instructions: this.config?.prompt,
      },
    };
    this.openAISocket.send(JSON.stringify(event));
  }

  private async flushAndClose() {
    if (this.closing) return;
    this.closing = true;
    try {
      await this.postSummary();
    } catch (error) {
      logger.error({ err: error }, "Failed to post summary");
    }
    this.openAISocket?.close();
    this.twilioSocket.close();
  }

  private async postSummary() {
    if (!this.config) return;
    const transcript = this.transcript;
    const summary = this.summary ?? transcript.slice(-3).join(" ");
    await axios.post(
      `${this.bridgeConfig.nextApiUrl}/api/realtime/call-events`,
      {
        leadId: this.bridgeConfig.leadId,
        callSid: this.bridgeConfig.callSid ?? "",
        status: "completed",
        summary,
        sentiment: this.sentiment,
        transcript,
      },
      {
        headers: {
          Authorization: `Bearer ${this.bridgeConfig.apiKey}`,
        },
      }
    );
  }
}
