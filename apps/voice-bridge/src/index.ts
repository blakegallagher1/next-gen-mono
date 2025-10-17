import express from "express";
import http from "http";
import { WebSocketServer } from "ws";
import dotenv from "dotenv";
import { logger } from "./logger.js";
import { RealtimeBridge } from "./realtimeBridge.js";

dotenv.config();

const port = Number(process.env.PORT ?? 8787);
const nextApiUrl = process.env.NEXT_API_URL;
const bridgeApiKey = process.env.VOICE_BRIDGE_API_KEY;

if (!nextApiUrl) {
  throw new Error("NEXT_API_URL environment variable is required");
}

if (!bridgeApiKey) {
  throw new Error("VOICE_BRIDGE_API_KEY environment variable is required");
}

const app = express();
app.use(express.json());

app.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/twilio/status", (req, res) => {
  logger.info({ status: req.body }, "Twilio status callback");
  res.sendStatus(204);
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
  try {
    const url = new URL(request.url ?? "", `http://${request.headers.host}`);
    if (url.pathname !== "/media") {
      socket.destroy();
      return;
    }

    const leadId = url.searchParams.get("leadId");
    const scriptId = url.searchParams.get("scriptId");
    const callSid = url.searchParams.get("callSid");

    if (!leadId) {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      const bridge = new RealtimeBridge(ws, {
        leadId,
        scriptId,
        callSid: callSid ?? undefined,
        nextApiUrl,
        apiKey: bridgeApiKey,
      });
      bridge.start().catch((error) => {
        logger.error({ err: error }, "Bridge start failure");
        ws.close(1011, "bridge_start_error");
      });
    });
  } catch (error) {
    logger.error({ err: error }, "Failed to handle upgrade");
    socket.destroy();
  }
});

server.listen(port, () => {
  logger.info({ port }, "Voice bridge service started");
});
