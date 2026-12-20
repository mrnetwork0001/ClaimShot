export default function SectionLabel({ index, label }: { index: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-7 min-w-9 items-center justify-center rounded-full border border-ink/15 bg-paper px-2 font-mono text-[11px] font-semibold tabular-nums text-pine">
        {index}
      </span>
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/55">{label}</span>
      <span className="h-px flex-1 bg-ink/10" aria-hidden="true" />
    </div>
  );
}
