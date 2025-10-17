import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { propertyInputSchema } from "@/lib/validators";

export async function GET() {
  try {
    const properties = await prisma.property.findMany({
      include: {
        owner: true,
        leads: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ properties });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const data = await parseJsonBody(request, propertyInputSchema);
    const property = await prisma.property.create({ data });
    return NextResponse.json({ property }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
