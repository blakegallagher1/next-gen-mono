import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { callLogInputSchema } from "@/lib/validators";

interface Params {
  params: { id: string };
}

export async function POST(request: Request, { params }: Params) {
  try {
    const data = await parseJsonBody(request, callLogInputSchema);
    const call = await prisma.callLog.create({
      data: {
        ...data,
        leadId: params.id,
      },
    });
    await prisma.lead.update({
      where: { id: params.id },
      data: {
        lastContactedAt: new Date(),
        stageNotes: data.summary ?? undefined,
      },
    });
    return NextResponse.json({ call }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
