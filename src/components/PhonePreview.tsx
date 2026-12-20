import { MessageSquare } from "lucide-react";

export default function PhonePreview({ phone }: { phone: string }) {
  return (
    <div className="mx-auto w-full max-w-[280px]">
      <div className="rounded-[2.6rem] border border-white/10 bg-ink p-2.5 shadow-2xl shadow-black/30">
        <div className="relative overflow-hidden rounded-[2.1rem] bg-cream">
          {/* status bar */}
          <div className="relative flex items-center justify-between px-5 pb-2 pt-3 text-[11px] font-semibold text-ink/70">
            <span>9:41</span>
            <span className="absolute left-1/2 top-2 h-5 w-16 -translate-x-1/2 rounded-full bg-ink" />
            <span className="flex items-center gap-1">
              <span className="h-2 w-4 rounded-[2px] border border-ink/50" />
            </span>
          </div>

          {/* chat header */}
          <div className="flex flex-col items-center gap-0.5 border-b border-ink/10 pb-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-lime">
              <MessageSquare className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-semibold text-ink">ClaimShot</span>
            <span className="text-[10px] text-ink/45">Text Message · SMS</span>
          </div>

          {/* thread */}
          <div className="space-y-2.5 px-3.5 py-4 text-[11px] leading-snug">
            <div className="flex justify-end">
              <div className="max-w-[82%] rounded-2xl rounded-br-md bg-lime px-3 py-2 font-medium text-ink">
                START
              </div>
            </div>
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-paper px-3 py-2 text-ink/85 shadow-sm">
                ClaimShot ready. Text your delayed flight, crushed package, or surprise junk fee.
              </div>
            </div>
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-lime px-3 py-2 font-medium text-ink">
                BA117 LHR to JFK delayed 4.5h. Paid $780. They offered a $100 voucher.
              </div>
            </div>
            <div className="flex justify-start">
              <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-paper px-3 py-2 text-ink/85 shadow-sm">
                British Airways owes you <span className="font-semibold text-pine">£520 in cash</span> because your
                flight arrived 4.5 hours late. Send the letter by 17 Dec 2032 and say no to vouchers.
              </div>
            </div>
            <div className="flex justify-start">
              <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-paper px-3 py-2 text-ink/85 shadow-sm">
                Full PDF packet:{" "}
                <span className="font-mono text-[10px] text-pine">claim-shot.vercel.app/claim/CS-261219-4A2F</span>
              </div>
            </div>
          </div>

          {/* input bar */}
          <div className="border-t border-ink/10 px-3 py-3">
            <div className="flex items-center justify-between rounded-full border border-ink/15 bg-paper px-3.5 py-2 text-[11px] text-ink/35">
              Text Message
              <span className="h-5 w-5 rounded-full bg-ink/10" />
            </div>
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-ink/55">
        {phone ? (
          <>
            Text <span className="font-semibold text-ink">START</span> to{" "}
            <span className="font-mono text-pine">{phone}</span>
          </>
        ) : (
          <>
            Text <span className="font-semibold text-ink">START</span> on iMessage to open a claim
          </>
        )}
      </p>
    </div>
  );
}
