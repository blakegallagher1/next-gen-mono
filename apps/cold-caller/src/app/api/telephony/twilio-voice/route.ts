import { NextRequest, NextResponse } from "next/server";
import { optionalEnv } from "@/lib/env";

export async function POST(request: NextRequest) {
  const bridgeUrl = optionalEnv("VOICE_BRIDGE_URL");
  if (!bridgeUrl) {
    return new NextResponse("Twilio bridge not configured", { status: 500 });
  }

  const leadId = request.nextUrl.searchParams.get("leadId");
  const scriptId = request.nextUrl.searchParams.get("scriptId");
  const callSid = request.nextUrl.searchParams.get("CallSid") ?? "";

  if (!leadId) {
    return new NextResponse("Missing leadId", { status: 400 });
  }

  const streamUrl = new URL(bridgeUrl.replace(/^http/, "ws"));
  streamUrl.pathname = "/media";
  streamUrl.searchParams.set("leadId", leadId);
  if (scriptId) {
    streamUrl.searchParams.set("scriptId", scriptId);
  }
  if (callSid) {
    streamUrl.searchParams.set("callSid", callSid);
  }

  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${streamUrl.toString()}" />
  </Connect>
</Response>`;

  return new NextResponse(twiml, {
    headers: {
      "Content-Type": "text/xml",
    },
  });
}
