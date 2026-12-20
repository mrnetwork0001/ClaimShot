import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "claimshot",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    stack: {
      linqConfigured: Boolean(process.env.LINQ_WEBHOOK_SECRET && process.env.LINQ_API_TOKEN),
      linqLiveRepliesEnabled: process.env.LINQ_ENABLE_LIVE_REPLIES === "true",
      linqPhoneE164: process.env.NEXT_PUBLIC_LINQ_PHONE_E164 || "+14155550199",
      nebiusConfigured: Boolean(process.env.NEBIUS_API_KEY),
      nebiusModel: process.env.NEBIUS_MODEL_ID || "meta-llama/Meta-Llama-3.1-70B-Instruct",
      luxorConfigured: Boolean(process.env.LUXOR_API_KEY),
    },
  });
}
