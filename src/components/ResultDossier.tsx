"use client";

import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Cpu,
  Download,
  FileText,
  Link2,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { plainSummary } from "@/lib/plain";
import type { ClaimRecord } from "@/lib/types";

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function FactsStrip({ record }: { record: ClaimRecord }) {
  const { extracted, statutory } = record;
  const facts: Array<{ label: string; value: string }> = [
    { label: "Carrier / merchant", value: extracted.carrierOrMerchant },
    { label: "Reference", value: extracted.referenceNumber },
    { label: "Incident date", value: extracted.incidentDate },
  ];

  if (extracted.category === "flight") {
    if (extracted.originIata && extracted.destinationIata) {
      facts.push({ label: "Route", value: `${extracted.originIata} → ${extracted.destinationIata}` });
    }
    if (typeof extracted.delayHours === "number") {
      facts.push({ label: "Delay", value: `${extracted.delayHours} h` });
    }
  } else if (extracted.category === "package") {
    if (extracted.packageIssue) {
      facts.push({ label: "Issue", value: capitalize(extracted.packageIssue.replace("_", " ")) });
    }
    if (typeof extracted.declaredValueUsd === "number") {
      facts.push({ label: "Declared value", value: `$${extracted.declaredValueUsd}` });
    }
  } else {
    if (extracted.feeType) {
      facts.push({ label: "Fee type", value: capitalize(extracted.feeType.replace("_", " ")) });
    }
    if (typeof extracted.disputedAmountUsd === "number") {
      facts.push({ label: "Disputed", value: `$${extracted.disputedAmountUsd}` });
    }
  }

  if (typeof statutory.distanceKm === "number") {
    facts.push({ label: "Great-circle distance", value: `${statutory.distanceKm.toLocaleString()} km` });
  }

  return (
    <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-white/10 pt-6 sm:grid-cols-3 lg:grid-cols-6">
      {facts.map((f) => (
        <div key={f.label} className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-cream/40">{f.label}</div>
          <div className="mt-0.5 truncate text-sm font-medium text-cream">{f.value}</div>
        </div>
      ))}
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-cream/40">Filing deadline</div>
        <div className="mt-0.5 text-sm font-medium text-amber">{statutory.filingDeadlineDate}</div>
      </div>
    </div>
  );
}

export interface ResultDossierProps {
  record: ClaimRecord;
  pdfLoading: boolean;
  copiedLetter: boolean;
  copiedLink: boolean;
  stripePaymentLink: string;
  onDownloadPdf: () => void;
  onCopyLetter: () => void;
  onCopyLink: () => void;
}

export default function ResultDossier({
  record,
  pdfLoading,
  copiedLetter,
  copiedLink,
  stripePaymentLink,
  onDownloadPdf,
  onCopyLetter,
  onCopyLink,
}: ResultDossierProps) {
  const { statutory, nebius, luxor, extracted } = record;

  return (
    <section id="result" className="animate-fade-up scroll-mt-20 space-y-5">
      {/* Payout banner */}
      <div className="overflow-hidden rounded-3xl bg-ink text-cream shadow-md">
        <div className="perforation h-3 w-full bg-ink" aria-hidden="true" />
        <div className="bg-grid p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-lime">Case {record.caseId}</span>
                <span
                  className="animate-stamp rounded-full border border-lime/30 bg-lime/15 px-2.5 py-0.5 text-[11px] font-semibold text-lime"
                  style={{ animationDelay: "0.25s" }}
                >
                  {statutory.strength} STRENGTH
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-cream/80">
                  {statutory.jurisdiction}
                </span>
              </div>
              <div className="font-display text-4xl font-semibold tabular-nums tracking-tight text-cream sm:text-5xl">
                {statutory.payoutDisplay}
              </div>
              <p className="max-w-2xl text-base leading-snug text-cream sm:text-lg">
                <span className="mr-2 rounded bg-lime/15 px-1.5 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wider text-lime">
                  In plain words
                </span>
                {plainSummary(record)}
              </p>
              <p className="max-w-2xl text-xs text-cream/55">
                Legal basis: <span className="text-cream/75">{statutory.statuteTitle}</span> - {statutory.statuteCitation}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={pdfLoading}
                onClick={onDownloadPdf}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-lime/90 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {pdfLoading ? "Compiling PDF…" : "Download PDF packet"}
              </button>
              <button
                type="button"
                onClick={onCopyLetter}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-cream transition hover:bg-white/20"
              >
                {copiedLetter ? <Check className="h-4 w-4 text-lime" /> : <Copy className="h-4 w-4" />}
                {copiedLetter ? "Copied letter" : "Copy claim email"}
              </button>
              <a
                href={statutory.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-cream px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-white"
              >
                Open claim portal
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          <FactsStrip record={record} />

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-cream/60">
            <span className="inline-flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-lime" />
              Shareable proof card:
              <a href={`/claim/${record.caseId}`} className="font-mono text-lime hover:underline">
                /claim/{record.caseId}
              </a>
            </span>
            <button
              type="button"
              onClick={onCopyLink}
              className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-cream transition hover:bg-white/20"
            >
              {copiedLink ? "Copied" : "Copy link"}
            </button>
            <span className="text-cream/40">·</span>
            <span>Deadline: {statutory.filingDeadlineDate} ({statutory.filingWindowLabel})</span>
          </div>
        </div>
      </div>

      {/* Sponsor telemetry */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-start justify-between gap-4 rounded-2xl border border-ink/10 bg-paper p-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Cpu className="h-4 w-4 text-pine" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink/60">
                Nebius Token Factory
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  nebius.mode === "live" ? "bg-pine/10 text-pine" : "bg-amber/20 text-amber-900"
                }`}
              >
                {nebius.mode}
              </span>
            </div>
            <div className="break-all font-mono text-xs text-ink">{nebius.model}</div>
            <div className="text-[11px] text-ink/55">
              {nebius.extraction === "model" ? "Facts read by the model" : "Facts read by the local parser"}
              {nebius.promptTokens ? ` · ${nebius.promptTokens} in / ${nebius.completionTokens} out tokens` : ""}
            </div>
            {nebius.note && <p className="text-[11px] leading-relaxed text-ink/50">{nebius.note}</p>}
          </div>
          <div className="shrink-0 space-y-0.5 text-right font-mono text-xs">
            <div className="font-semibold text-ink">{nebius.latencyMs} ms</div>
            <div className="text-ink/50">{nebius.tokensPerSec} tok/s</div>
          </div>
        </div>

        <div className="flex items-start justify-between gap-4 rounded-2xl border border-ink/10 bg-paper p-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Terminal className="h-4 w-4 text-pine" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink/60">
                Luxor Agent Cloud Sandbox
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  luxor.mode === "luxor-sandbox" ? "bg-pine/10 text-pine" : "bg-ink/5 text-ink/60"
                }`}
              >
                {luxor.mode}
              </span>
            </div>
            <div className="truncate font-mono text-xs text-ink/70">
              digest={luxor.verifiedDigest} · exit={luxor.exitCode}
              {luxor.sandboxId ? ` · id=${luxor.sandboxId}` : ""}
            </div>
            {luxor.note && <p className="text-[11px] leading-relaxed text-ink/50">{luxor.note}</p>}
          </div>
          <div className="shrink-0 space-y-0.5 text-right font-mono text-xs">
            <div className="font-semibold text-ink">{luxor.durationMs} ms</div>
            <div className="text-ink/50">python3</div>
          </div>
        </div>
      </div>

      {/* Detail grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Demand letter */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-3xl border border-ink/10 bg-paper p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-ink/10 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-pine" />
                <h3 className="text-sm font-semibold text-ink">Your claim letter, ready to send</h3>
              </div>
              <button
                type="button"
                onClick={onCopyLetter}
                className="text-xs font-semibold text-pine transition hover:text-pine-dark"
              >
                {copiedLetter ? "Copied!" : "Copy text"}
              </button>
            </div>
            <pre className="mt-4 max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-2xl border border-ink/10 bg-cream/60 p-4 font-sans text-xs leading-relaxed text-ink/80 sm:text-sm">
              {statutory.demandLetter}
            </pre>
          </div>

          <div className="rounded-3xl border border-ink/10 bg-paper p-5 sm:p-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink/50">
              What ClaimShot read from your message
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/75">{extracted.summary}</p>
            {extracted.claimantName && (
              <p className="mt-2 text-xs text-ink/50">Demand letter addressed to: {extracted.claimantName}</p>
            )}
          </div>

          {stripePaymentLink && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-pine/20 bg-pine/5 p-4">
              <div className="text-xs text-ink/75">
                <span className="font-semibold text-ink">
                  Did ClaimShot help you recover {statutory.payoutDisplay}?
                </span>{" "}
                Support the builder or unlock custom escalation follow-ups.
              </div>
              <a
                href={stripePaymentLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-3.5 py-2 text-xs font-semibold text-cream transition hover:bg-pine-dark"
              >
                Tip $3 / Pro kit
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* Breakdown, checklist, follow-up plan */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-ink/10 bg-paper p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink/50">
              How we got this amount
              {typeof statutory.distanceKm === "number" ? ` · ${statutory.distanceKm.toLocaleString()} km` : ""}
            </h3>
            <div className="mt-3 space-y-2.5">
              {statutory.breakdown.map((item, idx) => (
                <div key={idx} className="rounded-2xl border border-ink/10 bg-cream/60 p-3.5">
                  <div className="flex items-start justify-between gap-3 text-sm font-semibold text-ink">
                    <span>{item.label}</span>
                    <span className="shrink-0 font-mono tabular-nums text-pine">
                      {item.currency} {item.amount}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink/60">{item.basis}</p>
                </div>
              ))}
            </div>
            <ul className="mt-3 space-y-2">
              {statutory.secondaryRights.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-ink/65">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-ink/10 bg-paper p-5">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-pine" />
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink/50">Evidence checklist</h3>
            </div>
            <ul className="mt-3 space-y-2">
              {statutory.evidenceChecklist.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-ink/70">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-ink/20 text-[9px] font-semibold text-ink/40">
                    {i + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-ink/10 bg-paper p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-pine" />
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink/50">If they do not pay</h3>
            </div>
            <div className="mt-3 space-y-3">
              {statutory.escalationLadder.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3 text-xs">
                  <span className="shrink-0 rounded-md border border-pine/20 bg-pine/10 px-2 py-0.5 font-mono font-semibold text-pine">
                    {step.day}
                  </span>
                  <div>
                    <div className="font-semibold text-ink">{step.title}</div>
                    <div className="mt-0.5 leading-relaxed text-ink/60">{step.action}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
