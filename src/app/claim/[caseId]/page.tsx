import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileText,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { getClaim } from "@/lib/store";

export default async function ShareableClaimPage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const record = await getClaim(caseId);

  if (!record) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream p-6">
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-ink/10 bg-paper p-7 text-center shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ink text-lime">
            <Scale className="h-5 w-5" />
          </div>
          <h1 className="font-display text-xl font-semibold text-ink">Case {caseId} is no longer in memory</h1>
          <p className="text-sm leading-relaxed text-ink/60">
            ClaimShot keeps claim details ephemeral for privacy. Run the check again and you will get a fresh verified
            demand packet in seconds, with no login.
          </p>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-ink-soft"
          >
            <ArrowLeft className="h-4 w-4 text-lime" />
            Check your flight, parcel, or bill
          </Link>
        </div>
      </main>
    );
  }

  const { statutory } = record;

  return (
    <main className="min-h-screen bg-cream px-2 py-10 sm:px-3 sm:py-14">
      <div className="mx-auto max-w-2xl space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/60 transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to ClaimShot
        </Link>

        <div className="overflow-hidden rounded-3xl bg-ink text-cream shadow-md">
          <div className="bg-grid space-y-4 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-lime">
                Verified recovery card · {record.caseId}
              </span>
              <span className="rounded-full border border-lime/30 bg-lime/15 px-2.5 py-0.5 text-[11px] font-semibold text-lime">
                {statutory.strength}
              </span>
            </div>
            <div className="font-display text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl">{statutory.payoutDisplay}</div>
            <div className="text-sm text-cream/70">
              {statutory.statuteTitle} · {statutory.jurisdiction}
            </div>
            <div className="border-t border-white/10 pt-3 font-mono text-[11px] text-cream/50">
              Deadline: {statutory.filingDeadlineDate} · Luxor digest: {record.luxor.verifiedDigest}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`/api/packet?caseId=${encodeURIComponent(record.caseId)}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-lime px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-lime/90"
              >
                <Download className="h-4 w-4" />
                Download PDF packet
              </a>
              <a
                href={statutory.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-cream px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-white"
              >
                {statutory.portalName}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-ink/10 bg-paper p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-pine" />
            <h2 className="text-sm font-semibold text-ink">Why this amount</h2>
          </div>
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

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-ink/10 bg-paper p-5">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-pine" />
            <div className="text-xs leading-relaxed text-ink/65">
              <span className="font-semibold text-ink">
                Have a delayed flight, smashed parcel, or surprise fee?
              </span>{" "}
              Run your own statutory check in seconds. No signup.
            </div>
          </div>
          <Link
            href="/"
            className="shrink-0 min-h-10 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition hover:bg-ink-soft"
          >
            Check mine
          </Link>
        </div>
      </div>
    </main>
  );
}
