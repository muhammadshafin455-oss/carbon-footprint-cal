"use client";

import { useRef, useState } from "react";
import ActivityForm from "@/components/ActivityForm";
import Card from "@/components/Card";
import HistoryPanel from "@/components/HistoryPanel";
import ReferenceTables from "@/components/ReferenceTables";
import Results from "@/components/Results";
import { getActivity, loadSampleCaseStudy, type Entry } from "@/lib/calculator";
import { fmt } from "@/lib/format";
import { MAX_HISTORY, recordCalculation, useHistory } from "@/lib/history";

type Tab = "calculator" | "history" | "method";

// How long the "Calculating..." loader is shown (in milliseconds).
const LOADING_TIME = 800;

export default function Calculator() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [tab, setTab] = useState<Tab>("calculator");
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const history = useHistory();

  // Every change to the list goes through here, so the user always sees
  // a short loader on the right side before the new results appear.
  function updateEntries(newEntries: Entry[]) {
    setEntries(newEntries);
    setLoading(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoading(false), LOADING_TIME);
  }

  // A new activity from the form: add it to the list AND save it to the history.
  function addEntry(entry: Entry) {
    updateEntries([...entries, entry]);
    recordCalculation(entry);
  }

  // "Add to calculator" in the history tab: put an old calculation back in the list.
  function addFromHistory(entry: Entry) {
    updateEntries([...entries, entry]);
    setTab("calculator");
  }

  function removeEntry(index: number) {
    updateEntries(entries.filter((_, i) => i !== index));
  }

  return (
    <div>
      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ["calculator", "Calculator"],
            ["history", `History (${history.length}/${MAX_HISTORY})`],
            ["method", "Method, sectors & emission factors"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={
              "rounded-full px-4 py-2 text-sm font-medium transition " +
              (tab === key
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "method" ? (
        <ReferenceTables />
      ) : tab === "history" ? (
        <HistoryPanel onUseAgain={addFromHistory} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* Left column: input */}
          <div className="space-y-6">
            <Card title="1. Add an activity">
              <ActivityForm
                busy={loading}
                onAdd={addEntry}
              />
            </Card>

            <Card title="2. Your activities">
              <div className="mb-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => updateEntries(loadSampleCaseStudy())}
                  className="flex-1 rounded-lg border border-emerald-600 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Load sample case study
                </button>
                <button
                  type="button"
                  onClick={() => updateEntries([])}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Clear all
                </button>
              </div>
              <p className="mb-3 text-xs text-slate-500">
                Sample case study: a textile mill (one year of data).
              </p>

              {entries.length === 0 ? (
                <p className="text-sm text-slate-500">No activities yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {entries.map((e, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 py-2">
                      <div className="text-sm">
                        <p className="font-medium text-slate-900">{e.activity}</p>
                        <p className="text-slate-500">
                          {fmt(e.amount)} {getActivity(e.activity).unit} · {e.tier}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeEntry(i)}
                        className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Right column: results (with a loader on top while calculating) */}
          <div className="relative" aria-busy={loading}>
            <Results entries={entries} />
            {loading && <LoadingOverlay />}
          </div>
        </div>
      )}
    </div>
  );
}

/** Covers the results with a blur and a spinner while they are being calculated. */
function LoadingOverlay() {
  return (
    <div className="absolute inset-0 z-10 flex justify-center rounded-2xl bg-white/70 backdrop-blur-sm">
      <div className="sticky top-1/3 mt-24 flex h-fit flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 shadow-lg ring-1 ring-slate-200">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
        <p className="text-sm font-medium text-slate-700">Calculating emissions...</p>
      </div>
    </div>
  );
}
