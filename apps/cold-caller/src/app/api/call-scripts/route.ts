import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { callScriptSchema } from "@/lib/validators";

export async function GET() {
  try {
    const scripts = await prisma.callScript.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ scripts });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const data = await parseJsonBody(request, callScriptSchema);
    const script = await prisma.callScript.create({ data });
    return NextResponse.json({ script }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
