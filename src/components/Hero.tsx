import {
  BadgeCheck,
  CheckCircle2,
  Cpu,
  FileText,
  MessageSquare,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { SAMPLE_CASES, type SampleCase } from "@/lib/samples";

const STATUTES = [
  "EU261 · Regulation (EC) 261/2004",
  "UK261 · Air Passenger Rights 2019",
  "US DOT · 14 CFR Part 259",
  "US DOT · 14 CFR Part 250",
  "Montreal Convention · Art. 17 / 19 / 22",
  "FTC · 16 CFR Part 435",
  "FCBA · 15 U.S.C. § 1666",
  "FTC Act · Section 5",
];

const STATS = [
  { value: "£520", label: "UK261 long-haul payout" },
  { value: "$2,000", label: "Montreal baggage cap" },
  { value: "7 days", label: "US DOT refund clock" },
  { value: "60 days", label: "FCBA dispute window" },
];

export default function Hero({
  smsHref,
  linqPhoneE164,
  onQuickSample,
}: {
  smsHref: string;
  linqPhoneE164: string;
  onQuickSample: (sample: SampleCase) => void;
}) {
  return (
    <section id="top" className="relative overflow-hidden bg-ink text-cream">
      <div className="absolute inset-0 bg-grid" />
      <div className="animate-drift absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-pine/40 blur-3xl will-change-transform" />
      <div className="animate-drift absolute -bottom-56 -right-32 h-[30rem] w-[30rem] rounded-full bg-lime/10 blur-3xl [animation-delay:-9s] will-change-transform" />

      <div className="relative mx-auto grid max-w-7xl gap-10 px-2 pb-8 pt-8 sm:px-3 sm:pb-10 sm:pt-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium tracking-wide text-cream/80">
            <span className="h-1.5 w-1.5 rounded-full bg-lime" />
            Merry Shipmas 2026 · Linq · Nebius · Luxor
          </div>

          <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-cream sm:text-6xl">
            Don&apos;t leave your refund
            <span className="block text-lime">with the airline.</span>
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-cream/75 sm:text-lg">
            One screenshot or one text in. The payout the rules require and a ready-to-send demand letter out.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {linqPhoneE164 ? (
              <>
                <a
                  href={smsHref}
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-ink shadow-lg shadow-lime/10 transition hover:bg-lime/90"
                >
                  <MessageSquare className="h-4 w-4" />
                  Text START on iMessage
                  <span className="hidden font-mono text-xs font-medium text-ink/60 sm:inline">{linqPhoneE164}</span>
                </a>
                <a
                  href="#check"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-cream transition hover:bg-white/10"
                >
                  Check my claim
                </a>
              </>
            ) : (
              <>
                <a
                  href="#check"
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-ink shadow-lg shadow-lime/10 transition hover:bg-lime/90"
                >
                  Check my claim
                </a>
                <a
                  href="#how"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-cream transition hover:bg-white/10"
                >
                  See how it works
                </a>
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-cream/40">Try a real case:</span>
            {SAMPLE_CASES.slice(0, 4).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onQuickSample(s)}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-cream/80 transition hover:border-lime/40 hover:bg-white/10 hover:text-cream"
              >
                <span className="font-semibold">{s.label}</span>
                <span className="font-mono text-[10px] text-lime">{s.badge}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-cream/40">Built with</span>
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <li>
                <a
                  href="https://linqapp.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Linq"
                  className="inline-flex items-center opacity-85 transition hover:opacity-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/partners/linq-logo-white.svg" alt="Linq" width={56} height={25} className="h-[22px] w-auto" />
                </a>
              </li>
              {[
                { name: "Nebius Token Factory", href: "https://dev.nebius.com/token-factory", logo: "/brand/partners/nebius.png", round: false },
                { name: "Luxor Agent Cloud", href: "https://luxor.ai", logo: "/brand/partners/luxor.png", round: false },
              ].map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-cream/70 opacity-85 transition hover:text-cream hover:opacity-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.logo}
                      alt=""
                      width={20}
                      height={20}
                      className={`h-5 w-5 object-contain ${item.round ? "rounded-[5px]" : ""}`}
                    />
                    <span>{item.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-cream/60">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-lime" />
              EU261 · UK261 · US DOT · FTC · FCBA
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-lime" />
              No signup, no stored personal details
            </span>
          </div>
        </div>

        {/* Sample verified payout card */}
        <div className="relative lg:col-span-5">
          <div className="absolute -top-4 right-2 z-10 inline-flex rotate-2 items-center gap-1.5 rounded-full border border-white/15 bg-ink-soft px-3 py-1 font-mono text-[11px] text-lime shadow-lg">
            <Cpu className="h-3 w-3" />
            Example result
          </div>

          <div className="animate-sway relative overflow-hidden rounded-3xl border border-ink/10 bg-paper p-6 text-ink shadow-2xl shadow-black/40 will-change-transform hover:[animation-play-state:paused]">
            <span aria-hidden="true" className="scan-line animate-scan pointer-events-none absolute inset-0 z-10" />
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink/50">Verified payout</span>
              <span
                className="animate-stamp inline-flex items-center gap-1 rounded-full bg-pine/10 px-2 py-0.5 text-[11px] font-semibold text-pine"
                style={{ animationDelay: "0.45s" }}
              >
                <BadgeCheck className="h-3 w-3" />
                HIGH STRENGTH
              </span>
            </div>

            <div className="mt-3 flex items-end gap-2">
              <span className="font-display text-5xl font-semibold tabular-nums tracking-tight text-ink">£520</span>
              <span className="pb-1.5 text-xs font-medium text-ink/50">UK261 Air Passenger Rights</span>
            </div>

            <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink/60">British Airways BA117 · LHR → JFK</span>
                <span className="font-mono font-semibold text-ink">5,541 km</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink/60">Arrival delay</span>
                <span className="font-mono font-semibold text-ink">4.5 hours</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink/60">Airline voucher offered</span>
                <span className="font-mono font-semibold text-pine">Rejected - cash required</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-ink px-3 py-2.5 text-xs text-cream">
              <FileText className="h-3.5 w-3.5 text-lime" />
              PDF demand packet ready
              <span className="ml-auto font-mono text-[10px] text-cream/50">CS-261219-4A2F</span>
            </div>
          </div>

          <div className="absolute -bottom-5 left-0 z-10 inline-flex -rotate-2 items-center gap-1.5 rounded-full border border-white/15 bg-ink-soft px-3 py-1.5 font-mono text-[11px] text-cream/80 shadow-lg">
            <Terminal className="h-3 w-3 text-lime" />
            Statute: UK261 Art. 7
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-white/10 px-2 sm:grid-cols-4 sm:divide-x sm:px-3">
          {STATS.map((s) => (
            <div key={s.label} className="px-2 py-3 sm:px-6">
              <div className="font-display text-3xl font-semibold tabular-nums tracking-tight text-lime sm:text-4xl">
                {s.value}
              </div>
              <div className="mt-1 text-[11px] uppercase tracking-wider text-cream/50">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Statute ticker */}
      <div className="relative border-t border-white/10 py-3">
        <div className="fade-x overflow-hidden">
          <div className="animate-marquee flex w-max will-change-transform hover:[animation-play-state:paused]">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={copy === 1}>
                {STATUTES.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-8 whitespace-nowrap font-mono text-[11px] uppercase tracking-wider text-cream/45"
                  >
                    {s}
                    <span className="h-1 w-1 rounded-full bg-lime/70" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
