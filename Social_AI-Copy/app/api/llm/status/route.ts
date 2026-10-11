import { NextResponse } from "next/server";
import { publicLLMStatus } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Client-safe view of the configured LLM provider — never returns the API key. */
export async function GET() {
  return NextResponse.json(publicLLMStatus());
}
