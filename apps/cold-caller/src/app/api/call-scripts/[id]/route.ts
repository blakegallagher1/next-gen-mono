import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError, parseJsonBody } from "@/lib/http";
import { callScriptSchema } from "@/lib/validators";

interface Params {
  params: { id: string };
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const script = await prisma.callScript.findUnique({ where: { id: params.id } });
    if (!script) {
      return NextResponse.json({ error: "Call script not found" }, { status: 404 });
    }
    return NextResponse.json({ script });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const data = await parseJsonBody(request, callScriptSchema.partial());
    const script = await prisma.callScript.update({
      where: { id: params.id },
      data,
    });
    return NextResponse.json({ script });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    await prisma.callScript.delete({ where: { id: params.id } });
    return NextResponse.json({ status: "deleted" });
  } catch (error) {
    return handleError(error);
  }
}
