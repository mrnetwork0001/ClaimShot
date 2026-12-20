import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { ClaimRecord } from "./types";

function sanitizePdfText(input: string): string {
  // Standard PDF WinAnsi fonts don't support arrows/special Unicode glyphs cleanly
  return input
    .replace(/→/g, "->")
    .replace(/\u2014/g, "-")
    .replace(/–/g, "-")
    .replace(/“|”/g, '"')
    .replace(/‘|’/g, "'")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/€/g, "EUR ")
    .replace(/£/g, "GBP ")
    .replace(/[^\x20-\x7E\n]/g, "");
}

function wrapLines(text: string, maxChars: number): string[] {
  const out: string[] = [];
  for (const para of sanitizePdfText(text).split("\n")) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    const words = para.split(/\s+/);
    let line = "";
    for (const w of words) {
      if ((line + " " + w).trim().length > maxChars) {
        if (line) out.push(line);
        line = w;
      } else {
        line = line ? `${line} ${w}` : w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

export async function generateClaimPacketPdf(record: ClaimRecord): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 48;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 36) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  // Top Header Band
  page.drawRectangle({
    x: 0,
    y: pageHeight - 92,
    width: pageWidth,
    height: 92,
    color: rgb(0.06, 0.09, 0.14),
  });

  page.drawText("CLAIMSHOT // FORMAL CONSUMER DEMAND PACKET", {
    x: margin,
    y: pageHeight - 40,
    size: 13,
    font: fontBold,
    color: rgb(0.96, 0.97, 0.98),
  });

  page.drawText(
    sanitizePdfText(
      `Case ID: ${record.caseId}   |   Generated: ${record.createdAt.slice(0, 10)}   |   Jurisdiction: ${record.statutory.jurisdiction}`
    ),
    {
      x: margin,
      y: pageHeight - 62,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.75, 0.82, 0.9),
    }
  );

  y = pageHeight - 118;

  // Recovery Summary Box
  page.drawRectangle({
    x: margin,
    y: y - 66,
    width: pageWidth - margin * 2,
    height: 66,
    color: rgb(0.93, 0.98, 0.95),
    borderColor: rgb(0.09, 0.52, 0.36),
    borderWidth: 1,
  });

  page.drawText("CALCULATED STATUTORY ENTITLEMENT", {
    x: margin + 14,
    y: y - 20,
    size: 8.5,
    font: fontBold,
    color: rgb(0.07, 0.42, 0.29),
  });

  page.drawText(sanitizePdfText(`${record.statutory.payoutDisplay}  (${record.statutory.strength} STRENGTH)`), {
    x: margin + 14,
    y: y - 40,
    size: 16,
    font: fontBold,
    color: rgb(0.05, 0.28, 0.2),
  });

  page.drawText(
    sanitizePdfText(
      `Statute: ${record.statutory.statuteCitation}   |   Deadline: ${record.statutory.filingDeadlineDate}`
    ),
    {
      x: margin + 14,
      y: y - 56,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.18, 0.26, 0.24),
    }
  );

  y -= 90;

  // Section 1: Case Facts & Breakdown
  const drawHeading = (title: string) => {
    ensureSpace(32);
    page.drawText(sanitizePdfText(title), {
      x: margin,
      y,
      size: 11,
      font: fontBold,
      color: rgb(0.08, 0.12, 0.18),
    });
    y -= 6;
    page.drawLine({
      start: { x: margin, y },
      end: { x: pageWidth - margin, y },
      thickness: 0.75,
      color: rgb(0.82, 0.85, 0.89),
    });
    y -= 16;
  };

  drawHeading("1. INCIDENT & STATUTORY BREAKDOWN");
  const factLines = [
    `Carrier / Merchant: ${record.extracted.carrierOrMerchant}    |    Reference #: ${record.extracted.referenceNumber}`,
    `Incident Date: ${record.extracted.incidentDate}    |    Filing Window: ${record.statutory.filingWindowLabel}`,
    record.statutory.distanceKm ? `Calculated Route Distance (Haversine): ${record.statutory.distanceKm} km` : "",
    `Direct Claim Portal: ${record.statutory.portalName} (${record.statutory.portalUrl})`,
  ].filter(Boolean);

  for (const line of factLines) {
    ensureSpace(15);
    page.drawText(sanitizePdfText(line), { x: margin, y, size: 9.5, font: fontRegular, color: rgb(0.15, 0.19, 0.25) });
    y -= 14;
  }

  y -= 4;
  for (const item of record.statutory.breakdown) {
    ensureSpace(28);
    page.drawText(sanitizePdfText(`- ${item.label}: ${item.currency} ${item.amount}`), {
      x: margin + 8,
      y,
      size: 9.5,
      font: fontBold,
      color: rgb(0.09, 0.13, 0.2),
    });
    y -= 13;
    for (const wrapped of wrapLines(item.basis, 86)) {
      ensureSpace(13);
      page.drawText(wrapped, { x: margin + 16, y, size: 8.5, font: fontRegular, color: rgb(0.32, 0.37, 0.44) });
      y -= 12;
    }
  }

  y -= 10;
  drawHeading("2. FORMAL WRITTEN DEMAND LETTER (READY TO SEND)");
  for (const line of wrapLines(record.statutory.demandLetter, 88)) {
    ensureSpace(13);
    page.drawText(line, { x: margin, y, size: 9.2, font: fontRegular, color: rgb(0.12, 0.16, 0.22) });
    y -= 13;
  }

  y -= 10;
  drawHeading("3. EVIDENCE CHECKLIST & ESCALATION LADDER");
  for (const check of record.statutory.evidenceChecklist) {
    wrapLines(`[ ] ${check}`, 96).forEach((line, idx) => {
      ensureSpace(14);
      page.drawText(line, { x: margin + 6 + (idx ? 14 : 0), y, size: 9, font: fontRegular, color: rgb(0.15, 0.19, 0.25) });
      y -= 13;
    });
  }

  y -= 6;
  for (const step of record.statutory.escalationLadder) {
    wrapLines(`${step.day} -- ${step.title}: ${step.action}`, 92).forEach((line, idx) => {
      ensureSpace(14);
      page.drawText(line, {
        x: margin + 6 + (idx ? 14 : 0),
        y,
        size: 9,
        font: idx ? fontRegular : fontBold,
        color: rgb(0.1, 0.15, 0.22),
      });
      y -= 13;
    });
    y -= 2;
  }

  // Footer Verification Stamp
  ensureSpace(32);
  y -= 8;
  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 0.5,
    color: rgb(0.82, 0.85, 0.89),
  });
  y -= 13;
  for (const line of wrapLines(
    `Verification: Nebius (${record.nebius.model}, ${record.nebius.mode}, ${record.nebius.latencyMs}ms) | Luxor (${record.luxor.mode}, digest ${record.luxor.verifiedDigest})`,
    120
  )) {
    page.drawText(line, { x: margin, y, size: 7.8, font: fontRegular, color: rgb(0.45, 0.5, 0.56) });
    y -= 10;
  }

  return pdfDoc.save();
}
