import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";

export default function ClaimNotFound() {
  return (
      <main className="flex min-h-screen items-center justify-center bg-cream p-6">
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-ink/10 bg-paper p-7 text-center shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-ink text-lime">
            <Scale className="h-5 w-5" />
          </div>
          <h1 className="font-display text-xl font-semibold text-ink">This case is no longer available</h1>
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
