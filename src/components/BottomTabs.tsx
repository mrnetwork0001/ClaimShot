"use client";

import { useEffect, useState } from "react";
import { Banknote, BookOpen, ClipboardCheck, Scale, Stamp } from "lucide-react";

const TABS = [
  { id: "top", label: "Home", icon: Scale },
  { id: "recover", label: "Recover", icon: Banknote },
  { id: "check", label: "Check", icon: ClipboardCheck },
  { id: "proof", label: "Proof", icon: Stamp },
  { id: "faq", label: "FAQ", icon: BookOpen },
] as const;

export default function BottomTabs({ hasResult }: { hasResult: boolean }) {
  const [active, setActive] = useState<string>("top");
  const proofId = hasResult ? "result" : "turns";

  useEffect(() => {
    const ids = ["top", "recover", "check", proofId, "faq"];
    const onScroll = () => {
      const y = window.scrollY + 140;
      let current = "top";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= y) current = id === proofId ? "proof" : id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [proofId]);

  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-ink/10 bg-paper/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid grid-cols-5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          const href = tab.id === "proof" ? `#${proofId}` : `#${tab.id}`;
          return (
            <a
              key={tab.id}
              href={href}
              aria-current={isActive ? "true" : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-semibold uppercase tracking-wide transition ${
                isActive ? "text-pine" : "text-ink/45"
              }`}
            >
              {isActive && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-pine" />}
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.8} />
              {tab.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
