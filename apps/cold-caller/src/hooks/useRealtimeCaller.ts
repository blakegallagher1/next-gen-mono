"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CallScript, LeadWithRelations } from "@/types";

export type CallerStatus =
  | "idle"
  | "preparing"
  | "connecting"
  | "in_call"
  | "ended"
  | "error";

interface CallContext {
  lead: LeadWithRelations;
  script: CallScript;
  callerName: string;
}

export interface RealtimeCallerState {
  status: CallerStatus;
  transcript: string[];
  summary?: string;
  sentimentScore?: number;
  error?: string;
  audioLevel: number;
}

interface StartCallOptions extends CallContext {
  enableMicrophone?: boolean;
}

const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

export function useRealtimeCaller() {
  const [state, setState] = useState<RealtimeCallerState>({
    status: "idle",
    transcript: [],
    audioLevel: 0,
  });
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const monitorAudioLevel = useCallback(() => {
    if (!analyserRef.current) return;
    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const value = (dataArray[i] - 128) / 128;
      sum += value * value;
    }
    const rms = Math.sqrt(sum / dataArray.length);
    setState((prev) => ({ ...prev, audioLevel: Math.min(1, rms) }));
    rafRef.current = requestAnimationFrame(monitorAudioLevel);
  }, []);

  const attachAudioAnalyser = useCallback((stream: MediaStream) => {
    const audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    analyserRef.current = analyser;
    monitorAudioLevel();
  }, [monitorAudioLevel]);

  const stopPeerConnection = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.getSenders().forEach((sender) => sender.track?.stop());
      peerRef.current.close();
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    peerRef.current = null;
    localStreamRef.current = null;
    dataChannelRef.current = null;
    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.srcObject = null;
      audioRef.current.remove();
      audioRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopPeerConnection();
    };
  }, [stopPeerConnection]);

  const handleRealtimeEvent = useCallback((event: any) => {
    switch (event.type) {
      case "response.output_text.delta":
        if (event.delta?.content) {
          const text = event.delta.content.map((chunk: any) => chunk.text ?? "").join(" ").trim();
          if (text) {
            setState((prev) => ({ ...prev, transcript: [...prev.transcript, text] }));
          }
        }
        break;
      case "response.completed":
        if (event.response?.output_text) {
          const text = event.response.output_text.map((chunk: any) => chunk.text ?? "").join(" ").trim();
          if (text) {
            setState((prev) => ({ ...prev, summary: text }));
          }
        }
        break;
      case "response.error":
        setState((prev) => ({ ...prev, status: "error", error: event.error?.message }));
        break;
      default:
        break;
    }
  }, []);

  const startCall = useCallback(
    async ({ lead, script, enableMicrophone = false }: StartCallOptions) => {
      try {
        setState({ status: "preparing", transcript: [], audioLevel: 0 });

        await fetch("/api/realtime/start-call", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId: lead.id, scriptId: script.id }),
        }).catch(() => undefined);

        const sessionResponse = await fetch("/api/realtime/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId: lead.id, scriptId: script.id }),
        });
        if (!sessionResponse.ok) {
          const text = await sessionResponse.text();
          throw new Error(`Session error: ${text}`);
        }
        const { session } = await sessionResponse.json();
        const clientSecret: string | undefined = session?.client_secret?.value;
        if (!clientSecret) {
          throw new Error("Missing realtime client secret");
        }

        const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        peerRef.current = peer;
        setState((prev) => ({ ...prev, status: "connecting" }));

        let localStream: MediaStream | null = null;
        if (enableMicrophone && navigator.mediaDevices) {
          try {
            localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = localStream;
            localStream.getTracks().forEach((track) => peer.addTrack(track, localStream!));
          } catch (error) {
            console.warn("Microphone access denied", error);
          }
        }

        const remoteStream = new MediaStream();
        if (!audioRef.current) {
          const audio = document.createElement("audio");
          audio.style.display = "none";
          document.body.appendChild(audio);
          audioRef.current = audio;
        }
        audioRef.current.autoplay = true;
        audioRef.current.srcObject = remoteStream;

        peer.addEventListener("track", (event) => {
          event.streams[0].getAudioTracks().forEach((track) => remoteStream.addTrack(track));
          attachAudioAnalyser(remoteStream);
          audioRef.current?.play().catch(() => undefined);
        });

        const dataChannel = peer.createDataChannel("oai-events");
        dataChannelRef.current = dataChannel;
        dataChannel.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            handleRealtimeEvent(payload);
          } catch (error) {
            console.error("Failed to parse realtime event", error);
          }
        };

        peer.addEventListener("connectionstatechange", () => {
          if (peer.connectionState === "connected") {
            setState((prev) => ({ ...prev, status: "in_call" }));
          } else if (peer.connectionState === "failed" || peer.connectionState === "disconnected") {
            setState((prev) => ({ ...prev, status: "error", error: peer.connectionState }));
          }
        });

        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);

        const baseUrl = `https://api.openai.com/v1/realtime?model=${encodeURIComponent(
          session.model ?? "gpt-4o-realtime-preview"
        )}`;
        const answerResponse = await fetch(baseUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${clientSecret}`,
            "Content-Type": "application/sdp",
          },
          body: offer.sdp ?? "",
        });
        if (!answerResponse.ok) {
          const text = await answerResponse.text();
          throw new Error(`Realtime handshake failed: ${text}`);
        }
        const answer = await answerResponse.text();
        await peer.setRemoteDescription({ type: "answer", sdp: answer });
      } catch (error) {
        console.error(error);
        setState({
          status: "error",
          transcript: [],
          audioLevel: 0,
          error: error instanceof Error ? error.message : "Unknown realtime error",
        });
        stopPeerConnection();
      }
    },
    [attachAudioAnalyser, handleRealtimeEvent, stopPeerConnection]
  );

  const stopCall = useCallback(() => {
    stopPeerConnection();
    setState((prev) => ({ ...prev, status: "ended" }));
  }, [stopPeerConnection]);

  const reset = useCallback(() => {
    stopPeerConnection();
    setState({ status: "idle", transcript: [], audioLevel: 0 });
  }, [stopPeerConnection]);

  return useMemo(
    () => ({
      state,
      startCall,
      stopCall,
      reset,
    }),
    [reset, startCall, state, stopCall]
  );
}
