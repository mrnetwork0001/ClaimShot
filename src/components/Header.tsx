import { ArrowRight, MessageSquare, Scale } from "lucide-react";

export default function Header({ smsHref }: { smsHref: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-2 sm:px-3">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-lime shadow-sm">
            <Scale className="h-4 w-4" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-ink">ClaimShot</span>
          <span className="hidden rounded-full border border-pine/20 bg-pine/10 px-2 py-0.5 text-[11px] font-medium text-pine sm:inline">
            Zero login
          </span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-ink/70 md:flex">
          <a href="#recover" className="transition hover:text-ink">
            What you can recover
          </a>
          <a href="#how" className="transition hover:text-ink">
            How it works
          </a>
          <a href="#check" className="transition hover:text-ink">
            Check a claim
          </a>
          <a href="#faq" className="transition hover:text-ink">
            FAQ
          </a>
        </nav>

        <a
          href={smsHref}
          className="inline-flex items-center gap-2 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-cream shadow-sm transition hover:bg-ink-soft sm:text-sm"
        >
          {smsHref.startsWith("sms:") ? (
            <>
              <MessageSquare className="h-4 w-4 text-lime" />
              Text START
            </>
          ) : (
            <>
              Check a claim
              <ArrowRight className="h-4 w-4 text-lime" />
            </>
          )}
        </a>
      </div>
    </header>
  );
}
