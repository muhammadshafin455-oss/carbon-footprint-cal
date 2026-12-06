"use client";

import Card from "@/components/Card";
import type { Entry } from "@/lib/calculator";
import { MAX_HISTORY, clearHistory, useHistory } from "@/lib/history";
import { fmt } from "@/lib/format";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPanel({ onUseAgain }: { onUseAgain: (entry: Entry) => void }) {
  const history = useHistory();

  function handleClear() {
    if (window.confirm("Delete all saved calculations?")) clearHistory();
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Calculation history</h2>
          <p className="mt-1 text-sm text-slate-500">
            Every activity you add is saved here, newest first. Only the latest {MAX_HISTORY}{" "}
            calculations are kept: when a new one is added, the oldest is removed. History is
            saved in this browser only.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
            {history.length} / {MAX_HISTORY} saved
          </span>
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Clear history
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="py-12 text-center text-slate-500">
          <p className="font-medium text-slate-700">No saved calculations yet</p>
          <p className="mt-1 text-sm">Add an activity in the Calculator tab and it will appear here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">#</th>
                <th className="py-2 pr-4">Date &amp; time</th>
                <th className="py-2 pr-4">Activity</th>
                <th className="py-2 pr-4">Tier</th>
                <th className="py-2 pr-4 text-right">Amount</th>
                <th className="py-2 pr-4">Scope</th>
                <th className="py-2 pr-4 text-right">Result (t CO2e)</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {history.map((record, i) => (
                <tr key={record.id}>
                  <td className="py-2 pr-4 text-slate-400">{i + 1}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{formatTime(record.savedAt)}</td>
                  <td className="py-2 pr-4 font-medium text-slate-900">{record.entry.activity}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">{record.entry.tier}</td>
                  <td className="py-2 pr-4 text-right whitespace-nowrap">
                    {fmt(record.entry.amount)} {record.unit}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">{record.scope}</td>
                  <td className="py-2 pr-4 text-right font-semibold">{fmt(record.totalTCo2e, 3)}</td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onUseAgain(record.entry)}
                      className="rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap text-emerald-700 hover:bg-emerald-50"
                    >
                      Add to calculator
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
