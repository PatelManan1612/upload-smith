import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const input = await request.json();
    const { runCase } = await import("./runner.mjs");
    const output = await runCase(input);
    return NextResponse.json(output);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Playground failed" },
      { status: 500 },
    );
  }
}
