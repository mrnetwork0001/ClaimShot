import { MessageSquare, Scale } from "lucide-react";

export default function Header({ smsHref }: { smsHref: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-2 sm:px-3">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-lime shadow-sm">
            <Scale className="h-4 w-4" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-ink">ClaimShot</span>
          <span className="hidden rounded-full border border-pine/20 bg-pine/10 px-2 py-0.5 text-[11px] font-medium text-pine sm:inline">
            Zero login
          </span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-ink/70 md:flex">
          {[
            { href: "#recover", label: "What you can recover" },
            { href: "#how", label: "How it works" },
            { href: "#check", label: "Check a claim" },
            { href: "#faq", label: "FAQ" },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 transition hover:text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-pine after:transition-transform after:duration-300 hover:after:scale-x-100"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <a
          href={smsHref}
          className="inline-flex items-center gap-2 min-h-10 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream shadow-sm transition hover:bg-ink-soft sm:text-sm"
        >
          {smsHref.startsWith("sms:") ? (
            <>
              <MessageSquare className="h-4 w-4 text-lime" />
              Text START
            </>
          ) : (
            <>
              Check a claim
            </>
          )}
        </a>
      </div>
    </header>
  );
}
