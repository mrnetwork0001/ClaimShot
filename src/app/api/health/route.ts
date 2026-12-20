import { NextResponse } from "next/server";
import { isPersistentStoreConfigured } from "@/lib/store";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "claimshot",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    stack: {
      linqConfigured: Boolean(process.env.LINQ_WEBHOOK_SECRET && process.env.LINQ_API_TOKEN),
      linqLiveRepliesEnabled: process.env.LINQ_ENABLE_LIVE_REPLIES === "true",
      linqPhoneE164: process.env.NEXT_PUBLIC_LINQ_PHONE_E164 || "",
      nebiusConfigured: Boolean(process.env.NEBIUS_API_KEY && process.env.NEBIUS_MODEL_ID),
      nebiusModel: process.env.NEBIUS_MODEL_ID || "",
      luxorConfigured: Boolean(process.env.LUXOR_API_KEY),
      persistentStore: isPersistentStoreConfigured(),
      shipmasTelemetry: Boolean(process.env.SHIPMAS_TELEMETRY_KEY),
      shipmasProjectId: process.env.SHIPMAS_PROJECT_ID || "claimshot",
    },
  });
}
