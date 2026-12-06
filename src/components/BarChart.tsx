import { fmt } from "@/lib/format";

export interface Bar {
  label: string;
  value: number;
  color?: string; // Tailwind background class
  highlight?: boolean;
}

/** A simple horizontal bar chart made with Tailwind (no chart library). */
export default function BarChart({ bars, unit }: { bars: Bar[]; unit: string }) {
  const max = Math.max(...bars.map((b) => b.value), 0);
  const total = bars.reduce((sum, b) => sum + b.value, 0);

  return (
    <div className="space-y-3">
      {bars.map((bar) => {
        const width = max > 0 ? (bar.value / max) * 100 : 0;
        const share = total > 0 ? (bar.value / total) * 100 : 0;
        return (
          <div key={bar.label}>
            <div className="mb-1 flex justify-between gap-2 text-sm">
              <span className={bar.highlight ? "font-semibold text-red-700" : "text-slate-700"}>
                {bar.label}
              </span>
              <span className="shrink-0 tabular-nums text-slate-600">
                {fmt(bar.value)} {unit} ({fmt(share, 1)}%)
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={"h-full rounded-full " + (bar.color ?? "bg-emerald-500")}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
