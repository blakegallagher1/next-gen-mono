import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { handleError, HttpError } from "@/lib/http";
import { z } from "zod";

const eventSchema = z.object({
  leadId: z.string().cuid(),
  callSid: z.string(),
  status: z.string(),
  summary: z.string().optional(),
  sentiment: z.number().min(-1).max(1).optional(),
  transcript: z.array(z.string()).optional(),
  metadata: z.record(z.any()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get("authorization")?.replace("Bearer ", "");
    const expected = env("VOICE_BRIDGE_API_KEY");
    if (!expected) {
      throw new HttpError(500, "VOICE_BRIDGE_API_KEY is not configured");
    }
    if (apiKey !== expected) {
      throw new HttpError(401, "Unauthorized");
    }

    const payload = eventSchema.parse(await request.json());

    const lead = await prisma.lead.findUnique({
      where: { id: payload.leadId },
      include: { owner: true },
    });
    if (!lead) {
      throw new HttpError(404, "Lead not found");
    }

    await prisma.callLog.create({
      data: {
        leadId: payload.leadId,
        dialedNumber: lead.owner.phone,
        outcome: payload.status,
        summary: payload.summary,
        sentimentScore: payload.sentiment,
        metadata: payload.metadata ?? { transcript: payload.transcript },
      },
    });

    await prisma.activityLog.create({
      data: {
        leadId: payload.leadId,
        type: "CALL_SUMMARY",
        payload,
      },
    });

    return NextResponse.json({ status: "logged" });
  } catch (error) {
    return handleError(error);
  }
}
