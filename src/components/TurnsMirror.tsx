import { Radio } from "lucide-react";
import SectionLabel from "@/components/SectionLabel";
import type { RedactedTurn } from "@/lib/types";

export default function TurnsMirror({ turns }: { turns: RedactedTurn[] }) {
  return (
    <div>
      <SectionLabel index="04" label="Operator log" />
      <section className="mt-4 rounded-3xl border border-ink/10 bg-paper p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-pine" />
            <h2 className="text-sm font-semibold text-ink">Live redacted operator mirror</h2>
            <span className="rounded-full bg-cream px-2 py-0.5 font-mono text-[10px] text-ink/50">last 5 turns</span>
          </div>
          <p className="mt-1 text-xs text-ink/50">
            Phone numbers and emails are redacted server-side before they are stored.
          </p>
        </div>
        <a
          href="/api/turns"
          target="_blank"
          rel="noreferrer"
          className="font-mono text-xs text-pine hover:underline"
        >
          GET /api/turns
        </a>
      </div>

      {turns.length === 0 ? (
        <p className="py-8 text-center text-xs text-ink/50">
          No turns yet. Run a claim above and it will appear here.
        </p>
      ) : (
        <div className="divide-y divide-ink/10">
          {turns.map((t) => (
            <div key={t.id} className="space-y-1.5 py-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-ink/45">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-cream px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ink/60">
                    {t.channel}
                  </span>
                  <span>{t.senderHash}</span>
                  {t.payoutDisplay && <span className="font-semibold text-pine">{t.payoutDisplay}</span>}
                </div>
                <span>{t.latencyMs} ms</span>
              </div>
              <div className="text-ink/80">
                <span className="font-semibold text-ink/45">User:</span> {t.userText}
              </div>
              <div className="rounded-lg border border-ink/10 bg-cream/60 px-3 py-2 leading-relaxed text-ink/75">
                <span className="font-semibold text-pine">ClaimShot:</span> {t.assistantText.replace(/^ClaimShot:\s*/, "")}
              </div>
            </div>
          ))}
        </div>
      )}
      </section>
    </div>
  );
}
