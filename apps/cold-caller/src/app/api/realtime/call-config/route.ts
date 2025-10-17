import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { buildSystemPrompt } from "@/lib/realtime";
import { HttpError, handleError } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    const apiKey = request.headers.get("authorization")?.replace("Bearer ", "");
    const expected = env("VOICE_BRIDGE_API_KEY");
    if (!expected) {
      throw new HttpError(500, "VOICE_BRIDGE_API_KEY is not configured");
    }
    if (apiKey !== expected) {
      throw new HttpError(401, "Unauthorized");
    }

    const leadId = request.nextUrl.searchParams.get("leadId");
    const scriptId = request.nextUrl.searchParams.get("scriptId");

    if (!leadId) {
      throw new HttpError(400, "leadId is required");
    }

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: {
        owner: true,
        property: true,
      },
    });

    if (!lead) {
      throw new HttpError(404, "Lead not found");
    }

    const script = scriptId
      ? await prisma.callScript.findUnique({ where: { id: scriptId } })
      : await prisma.callScript.findFirst({ orderBy: { createdAt: "desc" } });

    if (!script) {
      throw new HttpError(404, "Call script not found");
    }

    const prompt = buildSystemPrompt({ lead, script });

    return NextResponse.json({
      prompt,
      voice: env("OPENAI_VOICE"),
      model: env("OPENAI_REALTIME_MODEL"),
      lead: {
        id: lead.id,
        ownerPhone: lead.owner.phone,
        ownerName: `${lead.owner.firstName} ${lead.owner.lastName}`,
        property: `${lead.property.name}, ${lead.property.city} ${lead.property.state}`,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
