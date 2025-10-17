import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, HttpError, parseJsonBody } from "@/lib/http";
import { env } from "@/lib/env";
import { buildSystemPrompt } from "@/lib/realtime";
import { z } from "zod";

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

    const scriptId = body.scriptId;
    const script = scriptId
      ? await prisma.callScript.findUnique({ where: { id: scriptId } })
      : await prisma.callScript.findFirst({ orderBy: { createdAt: "desc" } });

    if (!script) {
      throw new HttpError(400, "Call script not found");
    }

    const systemPrompt = buildSystemPrompt({ lead, script });

    const response = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env("OPENAI_API_KEY")}`,
        "Content-Type": "application/json",
        "OpenAI-Beta": "realtime=v1",
      },
      body: JSON.stringify({
        model: env("OPENAI_REALTIME_MODEL"),
        voice: env("OPENAI_VOICE"),
        modalities: ["audio", "text"],
        instructions: systemPrompt,
        temperature: 0.6,
        input_audio_format: "pcm16",
        output_audio_format: "mulaw",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new HttpError(response.status, `OpenAI session error: ${errorText}`);
    }

    const session = await response.json();

    return NextResponse.json({ session });
  } catch (error) {
    return handleError(error);
  }
}

