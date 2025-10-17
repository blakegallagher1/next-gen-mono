import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, HttpError, parseJsonBody } from "@/lib/http";
import { optionalEnv } from "@/lib/env";
import { z } from "zod";
import twilio from "twilio";

const requestSchema = z.object({
  leadId: z.string().cuid(),
  scriptId: z.string().cuid().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, requestSchema);

    const lead = await prisma.lead.findUnique({
      where: { id: body.leadId },
      include: {
        owner: true,
        property: true,
      },
    });

    if (!lead) {
      throw new HttpError(404, "Lead not found");
    }

    const script = body.scriptId
      ? await prisma.callScript.findUnique({ where: { id: body.scriptId } })
      : await prisma.callScript.findFirst({ orderBy: { createdAt: "desc" } });

    if (!script) {
      throw new HttpError(400, "Call script not found");
    }

    const accountSid = optionalEnv("TWILIO_ACCOUNT_SID");
    const authToken = optionalEnv("TWILIO_AUTH_TOKEN");
    const callerId = optionalEnv("TWILIO_CALLER_ID");
    const webhookUrl = optionalEnv("TWILIO_WEBHOOK_URL");

    if (!accountSid || !authToken || !callerId || !webhookUrl) {
      throw new HttpError(500, "Twilio environment variables are not configured");
    }

    const client = twilio(accountSid, authToken);
    const webhook = new URL(webhookUrl);
    webhook.searchParams.set("leadId", lead.id);
    if (script.id) {
      webhook.searchParams.set("scriptId", script.id);
    }

    const statusCallback = optionalEnv("VOICE_BRIDGE_URL")
      ? `${optionalEnv("VOICE_BRIDGE_URL")}/twilio/status`
      : undefined;

    const call = await client.calls.create({
      to: lead.owner.phone,
      from: callerId,
      url: webhook.toString(),
      statusCallback,
      statusCallbackEvent: statusCallback
        ? ["initiated", "ringing", "answered", "completed"]
        : undefined,
    });

    await prisma.activityLog.create({
      data: {
        leadId: lead.id,
        type: "CALL_INITIATED",
        payload: {
          callSid: call.sid,
          to: lead.owner.phone,
          property: lead.property.name,
          scriptId: script.id,
        },
      },
    });

    return NextResponse.json({ callSid: call.sid });
  } catch (error) {
    return handleError(error);
  }
}
