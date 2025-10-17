import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { ownerInputSchema } from "@/lib/validators";

export async function GET() {
  try {
    const owners = await prisma.owner.findMany({
      include: {
        properties: true,
        leads: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ owners });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const data = await parseJsonBody(request, ownerInputSchema);
    const owner = await prisma.owner.create({ data });
    return NextResponse.json({ owner }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
