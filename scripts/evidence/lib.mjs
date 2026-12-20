// Small helpers shared by the evidence scripts. No dependencies.
export function percentiles(values) {
  const v = values.filter((x) => typeof x === "number" && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return { n: 0 };
  const at = (p) => v[Math.min(v.length - 1, Math.ceil((p / 100) * v.length) - 1)];
  return { n: v.length, median: at(50), p90: at(90), slowest: v[v.length - 1], fastest: v[0] };
}
