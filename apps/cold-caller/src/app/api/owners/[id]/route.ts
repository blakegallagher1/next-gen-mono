import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { ownerInputSchema } from "@/lib/validators";

interface Params {
  params: { id: string };
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const owner = await prisma.owner.findUnique({
      where: { id: params.id },
      include: {
        properties: true,
        leads: {
          include: {
            property: true,
            calls: true,
          },
        },
      },
    });
    if (!owner) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 });
    }
    return NextResponse.json({ owner });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const data = await parseJsonBody(request, ownerInputSchema.partial());
    const owner = await prisma.owner.update({
      where: { id: params.id },
      data,
    });
    return NextResponse.json({ owner });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    await prisma.owner.delete({ where: { id: params.id } });
    return NextResponse.json({ status: "deleted" });
  } catch (error) {
    return handleError(error);
  }
}
