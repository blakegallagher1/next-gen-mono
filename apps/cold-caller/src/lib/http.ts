import { ZodSchema } from "zod";
import { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export async function parseJsonBody<T>(request: Request, schema: ZodSchema<T>) {
  const data = await request.json();
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid payload", parsed.error.flatten());
  }
  return parsed.data;
}

export function handleError(error: unknown) {
  console.error(error);
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message, details: error.details }, {
      status: error.status,
    });
  }
  if (error instanceof Error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
}
