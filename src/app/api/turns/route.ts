import { NextResponse } from "next/server";
import { redactPii } from "@/lib/linq";
import { getRecentTurns } from "@/lib/store";

export async function GET() {
  const turns = (await getRecentTurns(5)).map((t) => ({
    ...t,
    userText: redactPii(t.userText),
    assistantText: redactPii(t.assistantText),
  }));

  return NextResponse.json({
    ok: true,
    count: turns.length,
    piiRedacted: true,
    turns,
  });
}
