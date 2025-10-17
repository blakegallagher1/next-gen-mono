import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { propertyInputSchema } from "@/lib/validators";

interface Params {
  params: { id: string };
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const property = await prisma.property.findUnique({
      where: { id: params.id },
      include: {
        owner: true,
        leads: {
          include: { calls: true },
        },
      },
    });
    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }
    return NextResponse.json({ property });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const data = await parseJsonBody(request, propertyInputSchema.partial());
    const property = await prisma.property.update({
      where: { id: params.id },
      data,
    });
    return NextResponse.json({ property });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    await prisma.property.delete({ where: { id: params.id } });
    return NextResponse.json({ status: "deleted" });
  } catch (error) {
    return handleError(error);
  }
}
