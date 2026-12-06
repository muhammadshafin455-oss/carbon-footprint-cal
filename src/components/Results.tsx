"use client";

import BarChart from "@/components/BarChart";
import Card from "@/components/Card";
import {
  SCOPES,
  calculateAll,
  emissionsByActivity,
  findHotspot,
  getSolutions,
  isExampleFactor,
  scopeTotals,
  type Entry,
  type ResultRow,
} from "@/lib/calculator";
import { fmt } from "@/lib/format";

const SCOPE_COLORS = {
  "Scope 1": "bg-emerald-600",
  "Scope 2": "bg-sky-500",
  "Scope 3": "bg-amber-500",
};

const SCOPE_TEXT = {
  "Scope 1": "Direct emissions (fuels, vehicles, refrigerants)",
  "Scope 2": "Purchased electricity",
  "Scope 3": "Other indirect (waste)",
};

function downloadCsv(results: ResultRow[]) {
  const header = [
    "Activity", "Tier", "Amount", "Unit", "Scope", "IPCC sector",
    "CO2 (kg)", "CH4 (kg)", "N2O (kg)", "Other gases (kg)",
    "Total (kg CO2e)", "Total (t CO2e)",
  ];
  const lines = results.map((r) =>
    [
      r.activity, r.tier, r.amount, r.unit, r.scope, r.ipccSector,
      r.co2Kg, r.ch4Kg, r.n2oKg, r.otherGasesKg, r.totalKgCo2e, r.totalTCo2e,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(","),
  );
  const csv = [header.join(","), ...lines].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "carbon_footprint_results.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function Results({ entries }: { entries: Entry[] }) {
  if (entries.length === 0) {
    return (
      <Card>
        <div className="py-16 text-center text-slate-500">
          <p className="text-lg font-medium text-slate-700">No results yet</p>
          <p className="mt-1 text-sm">
            Add an activity on the left, or click <b>Load sample case study</b>.
          </p>
        </div>
      </Card>
    );
  }

  const { results, factorsUsed } = calculateAll(entries);
  const totals = scopeTotals(results);
  const grandTotal = totals["Scope 1"] + totals["Scope 2"] + totals["Scope 3"];
  const byActivity = emissionsByActivity(results);
  const hotspot = findHotspot(results);
  const usesTier1 = results.some((r) => r.tier === "Tier 1");
  const usesExample = factorsUsed.some(isExampleFactor);

  return (
    <div className="space-y-6">
      {/* Summary numbers */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SCOPES.map((scope) => (
          <div key={scope} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <span className={"h-3 w-3 rounded-full " + SCOPE_COLORS[scope]} />
              <p className="text-sm font-medium text-slate-600">{scope}</p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {fmt(totals[scope])}
            </p>
            <p className="text-xs text-slate-500">t CO2e · {SCOPE_TEXT[scope]}</p>
          </div>
        ))}
        <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
          <p className="text-sm font-medium text-slate-300">Total footprint</p>
          <p className="mt-2 text-2xl font-bold tabular-nums">{fmt(grandTotal)}</p>
          <p className="text-xs text-slate-400">t CO2e</p>
        </div>
      </div>

      {/* Notes */}
      {usesTier1 && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">
          <b>Uncertainty:</b> Tier 1 uses IPCC default factors, so it has <b>higher</b>{" "}
          uncertainty than Tier 2 and Tier 3.
        </div>
      )}
      {usesExample && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <b>Warning:</b> some factors used are EXAMPLE values. Replace them with official
          values in <code>src/data/emissionFactors.json</code> before using the results.
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Emissions by scope">
          <BarChart
            unit="t CO2e"
            bars={SCOPES.map((s) => ({ label: s, value: totals[s], color: SCOPE_COLORS[s] }))}
          />
        </Card>
        <Card title="Emissions by activity">
          <BarChart
            unit="t CO2e"
            bars={byActivity.map((a) => ({
              label: a.activity,
              value: a.tonnes,
              highlight: hotspot?.activity === a.activity,
              color: hotspot?.activity === a.activity ? "bg-red-500" : "bg-emerald-500",
            }))}
          />
        </Card>
      </div>

      {/* Hotspot and solutions */}
      {hotspot && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-600">Hotspot</p>
          <p className="mt-1 text-lg text-red-900">
            <b>{hotspot.activity}</b> is the biggest source: {fmt(hotspot.tonnes)} t CO2e (
            {fmt(hotspot.share, 1)}% of total emissions).
          </p>
        </div>
      )}

      <Card title="Reduction solutions">
        <div className="grid gap-4 md:grid-cols-2">
          {byActivity.map((a) => {
            const isHotspot = hotspot?.activity === a.activity;
            return (
              <div
                key={a.activity}
                className={
                  "rounded-xl border p-4 " +
                  (isHotspot ? "border-red-300 bg-red-50" : "border-slate-200")
                }
              >
                <p className="font-semibold text-slate-900">
                  {a.activity}
                  {isHotspot && (
                    <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
                      HOTSPOT
                    </span>
                  )}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {getSolutions(a.activity).map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Detailed table */}
      <Card title="Detailed results">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Activity</th>
                <th className="py-2 pr-4">Tier</th>
                <th className="py-2 pr-4 text-right">Amount</th>
                <th className="py-2 pr-4">Scope</th>
                <th className="py-2 pr-4 text-right">CO2 (kg)</th>
                <th className="py-2 pr-4 text-right">CH4 (kg)</th>
                <th className="py-2 pr-4 text-right">N2O (kg)</th>
                <th className="py-2 pr-4 text-right">Other (kg)</th>
                <th className="py-2 text-right">Total (t CO2e)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {results.map((r, i) => (
                <tr key={i}>
                  <td className="py-2 pr-4 font-medium text-slate-900">{r.activity}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{r.tier}</td>
                  <td className="py-2 pr-4 text-right whitespace-nowrap">
                    {fmt(r.amount)} {r.unit}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">{r.scope}</td>
                  <td className="py-2 pr-4 text-right">{fmt(r.co2Kg)}</td>
                  <td className="py-2 pr-4 text-right">{fmt(r.ch4Kg, 4)}</td>
                  <td className="py-2 pr-4 text-right">{fmt(r.n2oKg, 4)}</td>
                  <td className="py-2 pr-4 text-right">{fmt(r.otherGasesKg)}</td>
                  <td className="py-2 text-right font-semibold">{fmt(r.totalTCo2e, 3)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 font-bold">
                <td className="py-2" colSpan={8}>
                  Total
                </td>
                <td className="py-2 text-right">{fmt(grandTotal, 3)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={() => downloadCsv(results)}
          className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Download results (CSV)
        </button>
      </Card>

      {/* Factors used */}
      <Card title="Emission factors used">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Activity</th>
                <th className="py-2 pr-4">Tier</th>
                <th className="py-2 pr-4">Gas</th>
                <th className="py-2 pr-4 text-right">Factor</th>
                <th className="py-2 pr-4">Unit</th>
                <th className="py-2 pr-4 text-right">GWP</th>
                <th className="py-2 pr-4">Source</th>
                <th className="py-2">Year</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {factorsUsed.map((f, i) => (
                <tr key={i} className={isExampleFactor(f) ? "bg-amber-50" : ""}>
                  <td className="py-2 pr-4">{f.activity}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{f.tier}</td>
                  <td className="py-2 pr-4">{f.gas}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{f.factor}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{f.factor_unit}</td>
                  <td className="py-2 pr-4 text-right">{f.gwp}</td>
                  <td className="py-2 pr-4 text-xs text-slate-600">{f.source}</td>
                  <td className="py-2">{f.year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
