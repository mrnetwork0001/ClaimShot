"use client";

import { useState } from "react";
import {
  Cpu,
  FileText,
  MessageSquare,
  Package,
  Plane,
  Receipt,
  Scale,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import PhonePreview from "@/components/PhonePreview";
import SectionLabel from "@/components/SectionLabel";
import { SAMPLE_CASES, type SampleCase } from "@/lib/samples";

const RECOVERY_CARDS = [
  {
    id: "ba-uk261",
    icon: Plane,
    kicker: "Flights",
    title: "Delayed, cancelled or bumped",
    body: "Fixed statutory compensation for EU and UK flights, automatic cash refunds under the US DOT rule, and up to $1,550 for involuntary denied boarding.",
    statute: "EU261 · UK261 · 14 CFR 259 & 250",
    cta: "Try the BA117 case",
  },
  {
    id: "ups-crushed",
    icon: Package,
    kicker: "Parcels",
    title: "Damaged, lost or late delivery",
    body: "Carrier liability plus shipping refunds, with the merchant on the hook for the full order value when the carrier floor falls short under the FTC merchandise rule.",
    statute: "Carrier tariff · FTC 16 CFR 435",
    cta: "Try the crushed parcel",
  },
  {
    id: "hotel-junk-fee",
    icon: Receipt,
    kicker: "Bills",
    title: "Surprise fee or bogus charge",
    body: "Resort fees, sneaky renewals and ISP overcharges. Send written notice, then open a card dispute inside the 60-day Fair Credit Billing Act window.",
    statute: "FCBA 15 U.S.C. § 1666 · FTC § 5",
    cta: "Try the resort fee",
  },
] as const;

export function RecoveryCards({ onQuickSample }: { onQuickSample: (s: SampleCase) => void }) {
  return (
    <section id="recover" className="scroll-mt-16 bg-cream py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-2 sm:px-3">
        <SectionLabel index="01" label="What you can recover" />
        <div className="mt-5 max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            One photo in. A demand packet out.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink/65 sm:text-base">
            ClaimShot only quotes rules that are written down. Every figure comes with the statute, the math, and the
            deadline attached.
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {RECOVERY_CARDS.map((card) => {
            const Icon = card.icon;
            const sample = SAMPLE_CASES.find((s) => s.id === card.id) ?? SAMPLE_CASES[0];
            return (
              <article
                key={card.title}
                className="flex flex-col rounded-3xl border border-ink/10 bg-paper p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-pine/30 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-lime">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ink/40">{card.kicker}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">{card.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/65">{card.body}</p>
                <div className="mt-4 rounded-2xl bg-cream px-3 py-2 font-mono text-[11px] text-ink/60">{card.statute}</div>
                <button
                  type="button"
                  onClick={() => onQuickSample(sample)}
                  className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-pine/30 px-4 py-2 text-sm font-semibold text-pine transition hover:bg-pine/5"
                >
                  {card.cta}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "01",
    icon: MessageSquare,
    title: "Send it",
    body: "Text a photo to the ClaimShot number on iMessage, or drop it on this page. Linq gives the operator a real phone number. No app, no account.",
    tag: "Linq · One Text Away",
  },
  {
    n: "02",
    icon: Cpu,
    title: "It gets read and checked",
    body: "Nebius Token Factory pulls out the carrier, route, delay and value, and shows the model name and response time. A Luxor sandbox runs the statutory math and stamps a verification digest.",
    tag: "Nebius · Luxor Sandbox",
  },
  {
    n: "03",
    icon: FileText,
    title: "Send the demand",
    body: "Download the PDF demand packet, copy the letter, open the carrier's claim portal, and follow the Day 1 / 7 / 14 escalation ladder if they stall.",
    tag: "PDF packet · Escalation ladder",
  },
];

export function HowItWorks({ phone }: { phone: string }) {
  return (
    <section id="how" className="scroll-mt-16 border-y border-ink/10 bg-paper py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-2 sm:px-3">
        <SectionLabel index="03" label="How it works" />
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              From screenshot to statutory demand in under 10 seconds.
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-ink/10 bg-cream px-3 py-1.5 text-xs font-medium text-ink/70 sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5 text-pine" />
            Deterministic rules, AI only for reading
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.n} className="rounded-3xl border border-ink/10 bg-cream p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-pine">{step.n}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-lime">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{step.body}</p>
                <div className="mt-5 border-t border-ink/10 pt-3 font-mono text-[11px] text-ink/50">{step.tag}</div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <PhonePreview phone={phone} />
          </div>
          <div className="grid gap-4 rounded-3xl bg-ink p-6 text-cream sm:p-8 lg:col-span-7">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/partners/linq-cube-white.svg" alt="" width={18} height={18} className="h-[18px] w-[18px]" />
              </span>
              <div>
                <div className="text-sm font-semibold">Linq - One Text Away</div>
                <p className="mt-1 text-xs leading-relaxed text-cream/60">
                  Main challenge. A real phone number your agent answers on iMessage.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-lime">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/partners/nebius.png" alt="" width={18} height={18} className="h-[18px] w-[18px]" />
              </span>
              <div>
                <div className="text-sm font-semibold">Nebius Token Factory</div>
                <p className="mt-1 text-xs leading-relaxed text-cream/60">
                  Open-weight extraction with live model name, latency and tokens per second.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-lime">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/partners/luxor.png" alt="" width={18} height={18} className="h-[18px] w-[18px]" />
              </span>
              <div>
                <div className="text-sm font-semibold">Luxor Agent Cloud</div>
                <p className="mt-1 text-xs leading-relaxed text-cream/60">
                  A Linux microVM that runs the verification and returns a digest.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  {
    q: "Is this legal advice?",
    a: "No. ClaimShot is consumer-rights automation. It cites the written rules and calculates what you can ask for, then drafts the demand. For a dispute worth suing over, talk to a lawyer.",
  },
  {
    q: "What do I need to send?",
    a: "A sentence is enough: flight number, route, how late, and what you paid. A screenshot of the delay notice, a photo of a damaged box, or an invoice line item makes it stronger.",
  },
  {
    q: "What happens to my data?",
    a: "No account is created. Public conversation logs are redacted server-side, so phone numbers and emails never appear in /api/turns. Claim records are kept in ephemeral server memory.",
  },
  {
    q: "Does it work outside the EU and UK?",
    a: "ClaimShot covers EU261 and UK261 for European and UK departures, the US DOT refund and denied-boarding rules for US carriers and routes, carrier tariff plus FTC rules for parcels, and the Fair Credit Billing Act for card-billed fees.",
  },
  {
    q: "What do the sponsor badges mean?",
    a: "Nebius shows whether the live model or the offline fallback read your claim, with model name and latency. Luxor shows whether the statutory check ran inside a real sandbox or the local fallback, with its digest.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" className="scroll-mt-16 bg-cream py-10 sm:py-12">
      <div className="mx-auto max-w-4xl px-2 sm:px-3">
        <SectionLabel index="05" label="Questions" />
        <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          The fine print, in plain words.
        </h2>

        <div className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-3xl border border-ink/10 bg-paper">
          {FAQS.map((item, idx) => {
            const isOpen = open === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : idx)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink sm:px-6"
                >
                  {item.q}
                  <span
                    className={`text-lg font-normal text-pine transition-transform duration-200 ${
                      isOpen ? "rotate-45" : ""
                    }`}
                  >
                    +
                  </span>
                </button>
                {isOpen && (
                  <p className="animate-fade-in px-5 pb-5 text-sm leading-relaxed text-ink/65 sm:px-6">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-ink py-6 text-cream">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-2 sm:px-3 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream/10 text-lime">
              <Scale className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-semibold">ClaimShot</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-cream/50">
            Built for Merry Shipmas 2026 with Linq, Nebius Token Factory and Luxor Agent Cloud. Informational
            consumer-rights automation, not formal legal representation.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs text-cream/60">
          <a href="/api/health" target="_blank" rel="noreferrer" className="hover:text-lime">
            /api/health
          </a>
          <a href="/api/turns" target="_blank" rel="noreferrer" className="hover:text-lime">
            /api/turns
          </a>
          <a href="#check" className="hover:text-lime">
            Check a claim
          </a>
          <a href="#faq" className="hover:text-lime">
            FAQ
          </a>
        </div>
      </div>
    </footer>
  );
}
