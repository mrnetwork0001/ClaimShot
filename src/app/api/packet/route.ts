import { NextRequest, NextResponse } from "next/server";
import { generateClaimPacketPdf } from "@/lib/pdf";
import { getClaim } from "@/lib/store";
import type { ClaimRecord } from "@/lib/types";

export async function GET(req: NextRequest) {
  const caseId = req.nextUrl.searchParams.get("caseId")?.trim();
  if (!caseId) {
    return NextResponse.json({ ok: false, error: "Missing caseId query parameter" }, { status: 400 });
  }
  const record = await getClaim(caseId);
  if (!record) {
    return NextResponse.json({ ok: false, error: "Claim record not found (ephemeral server memory)" }, { status: 404 });
  }
  const pdfBytes = await generateClaimPacketPdf(record);
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ClaimShot-${record.caseId}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { record?: ClaimRecord };
    if (!body.record || !body.record.caseId || !body.record.statutory) {
      return NextResponse.json({ ok: false, error: "Missing valid claim record payload" }, { status: 400 });
    }
    const pdfBytes = await generateClaimPacketPdf(body.record);
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="ClaimShot-${body.record.caseId}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to generate PDF packet" },
      { status: 500 }
    );
  }
}
