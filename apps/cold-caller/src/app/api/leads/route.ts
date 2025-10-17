import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { leadInputSchema } from "@/lib/validators";

export async function GET() {
  try {
    const leads = await prisma.lead.findMany({
      include: {
        owner: true,
        property: true,
        calls: true,
      },
      orderBy: [
        { status: "asc" },
        { updatedAt: "desc" },
      ],
    });
    return NextResponse.json({ leads });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const data = await parseJsonBody(request, leadInputSchema);
    const lead = await prisma.lead.create({ data });
    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
