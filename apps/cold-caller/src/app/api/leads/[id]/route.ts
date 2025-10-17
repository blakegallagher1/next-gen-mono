import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { leadInputSchema } from "@/lib/validators";

interface Params {
  params: { id: string };
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const lead = await prisma.lead.findUnique({
      where: { id: params.id },
      include: {
        owner: true,
        property: true,
        calls: true,
      },
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }
    return NextResponse.json({ lead });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const data = await parseJsonBody(request, leadInputSchema.partial());
    const lead = await prisma.lead.update({
      where: { id: params.id },
      data,
    });
    return NextResponse.json({ lead });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    await prisma.lead.delete({ where: { id: params.id } });
    return NextResponse.json({ status: "deleted" });
  } catch (error) {
    return handleError(error);
  }
}
