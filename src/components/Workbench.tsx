"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  FileText,
  Loader2,
  Package,
  Plane,
  Receipt,
  Stamp,
  Terminal,
  Upload,
  X,
} from "lucide-react";
import SectionLabel from "@/components/SectionLabel";
import { SAMPLE_CASES, type SampleCase } from "@/lib/samples";
import type { ClaimCategory } from "@/lib/types";

const CATEGORIES: Array<{ id: ClaimCategory; label: string; icon: typeof Plane }> = [
  { id: "flight", label: "Flight delay / cancel", icon: Plane },
  { id: "package", label: "Damaged / lost parcel", icon: Package },
  { id: "junk_fee", label: "Junk fee / overcharge", icon: Receipt },
];

const PIPELINE_STEPS = [
  { label: "Extracting facts", detail: "Nebius Token Factory", icon: Cpu },
  { label: "Verifying statute", detail: "Luxor sandbox", icon: Terminal },
  { label: "Compiling demand packet", detail: "PDF + escalation ladder", icon: FileText },
];

export interface WorkbenchProps {
  category: ClaimCategory;
  onCategoryChange: (c: ClaimCategory) => void;
  text: string;
  onTextChange: (v: string) => void;
  claimantName: string;
  onClaimantNameChange: (v: string) => void;
  imageDataUrl?: string;
  imageName: string;
  onImageSelect: (file: File | null) => void;
  onClearImage: () => void;
  loading: boolean;
  error: string;
  notice?: string;
  onAnalyze: () => void;
  onPickSample: (s: SampleCase) => void;
}

export default function Workbench({
  category,
  onCategoryChange,
  text,
  onTextChange,
  claimantName,
  onClaimantNameChange,
  imageDataUrl,
  imageName,
  onImageSelect,
  onClearImage,
  loading,
  error,
  notice,
  onAnalyze,
  onPickSample,
}: WorkbenchProps) {
  const [progressStep, setProgressStep] = useState(0);

  useEffect(() => {
    if (!loading) {
      setProgressStep(0);
      return;
    }
    setProgressStep(0);
    const timer = window.setInterval(() => {
      setProgressStep((s) => Math.min(s + 1, PIPELINE_STEPS.length - 1));
    }, 1600);
    return () => window.clearInterval(timer);
  }, [loading]);

  return (
    <section id="check" className="scroll-mt-20 bg-cream pb-10 pt-8 sm:pb-12 sm:pt-10">
      <div className="mx-auto max-w-7xl px-2 sm:px-3">
        <SectionLabel index="02" label="Live workbench" />
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Check your claim
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              Pick a real holiday case or describe yours. ClaimShot extracts the facts, checks the statute, and builds
              the demand packet.
            </p>
          </div>
          <span className="self-start rounded-full border border-ink/10 bg-paper px-3 py-1 font-mono text-[11px] text-ink/50 sm:self-auto">
            POST /api/brain
          </span>
        </div>

        <div className="mt-4 overflow-hidden rounded-3xl border border-ink/10 bg-paper shadow-sm">
          {/* Category tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-ink/10 bg-cream/60 px-5 py-4 sm:px-6">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onCategoryChange(c.id)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-ink text-cream shadow-sm"
                      : "border border-ink/10 bg-paper text-ink/70 hover:border-pine/30 hover:text-ink"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-lime" : ""}`} />
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {/* Sample cases */}
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink/45">
                  Try a real case, one click
                </div>
                <div className="hidden text-[11px] text-ink/40 sm:block">Payout band updates live from the statute</div>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {SAMPLE_CASES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={loading}
                    onClick={() => onPickSample(s)}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-cream px-4 py-3 text-left transition hover:border-pine/40 hover:bg-pine/5 disabled:opacity-60"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{s.label}</span>
                      <span className="block truncate text-[11px] text-ink/50">{s.sublabel}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-pine/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-pine">
                      {s.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-12">
              <div className="space-y-2 md:col-span-8">
                <label
                  htmlFor="incident-details"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-ink/50"
                >
                  What happened? (flight #, route, delay hours, tracking #, or fee)
                </label>
                <textarea
                  id="incident-details"
                  value={text}
                  onChange={(e) => onTextChange(e.target.value)}
                  rows={5}
                  placeholder="Example: Delta DL402 JFK to LAX delayed 4 hours on 2026-12-19, ticket cost $510, declined rebooking..."
                  className="w-full resize-y rounded-2xl border border-ink/15 bg-cream/50 px-4 py-3 text-sm text-ink placeholder:text-ink/35 focus:border-pine focus:bg-paper focus:outline-none focus:ring-2 focus:ring-pine/15"
                />
              </div>

              <div className="space-y-4 md:col-span-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="claimant-name"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-ink/50"
                  >
                    Your name (for the demand letter)
                  </label>
                  <input
                    id="claimant-name"
                    type="text"
                    value={claimantName}
                    onChange={(e) => onClaimantNameChange(e.target.value)}
                    placeholder="Optional - e.g. Alex Rivera"
                    className="w-full rounded-2xl border border-ink/15 bg-cream/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/35 focus:border-pine focus:bg-paper focus:outline-none focus:ring-2 focus:ring-pine/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink/50">
                    Screenshot or photo (optional)
                  </span>
                  {imageDataUrl ? (
                    <div className="relative overflow-hidden rounded-2xl border border-ink/15 bg-cream">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imageDataUrl} alt={imageName || "Attached evidence"} className="h-24 w-full object-cover" />
                      <button
                        type="button"
                        onClick={onClearImage}
                        aria-label="Remove attached image"
                        className="absolute right-1.5 top-1.5 rounded-full bg-ink/80 p-1 text-cream transition hover:bg-ink"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="truncate px-2.5 py-1.5 text-[11px] text-ink/60">{imageName}</div>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 bg-cream/50 px-3 py-3.5 text-xs font-medium text-ink/60 transition hover:border-pine/50 hover:bg-pine/5">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Attach delay SMS or box photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          onImageSelect(e.target.files?.[0] ?? null);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {notice && !error && (
              <div className="rounded-2xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm font-medium text-ink">
                {notice}
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            {/* Loading pipeline */}
            {loading && (
              <div className="animate-fade-in grid gap-2 rounded-3xl border border-ink/10 bg-ink p-4 text-cream sm:grid-cols-3">
                {PIPELINE_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const done = idx < progressStep;
                  const active = idx === progressStep;
                  return (
                    <div
                      key={step.label}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 transition ${
                        active ? "bg-white/10" : "opacity-50"
                      }`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/10">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-lime" />
                        ) : active ? (
                          <Loader2 className="h-4 w-4 animate-spin text-lime" />
                        ) : (
                          <Icon className="h-4 w-4 text-cream/70" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">{step.label}</div>
                        <div className="truncate font-mono text-[10px] text-cream/50">{step.detail}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="max-w-md text-xs leading-relaxed text-ink/50">
                No account required. Phone numbers and emails are redacted from public logs before they are stored.
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={onAnalyze}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-cream shadow-sm transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-lime" />
                    Working through the rules…
                  </>
                ) : (
                  <>
                    <Stamp className="h-4 w-4 text-lime" />
                    Calculate payout &amp; build packet
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
