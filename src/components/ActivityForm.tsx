"use client";

import { useState } from "react";
import {
  ACTIVITIES,
  TIERS,
  TIER_INFO,
  checkNumber,
  gasesForActivity,
  getActivity,
  type Entry,
  type Tier,
} from "@/lib/calculator";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 " +
  "focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200";

export default function ActivityForm({
  onAdd,
  busy = false,
}: {
  onAdd: (entry: Entry) => void;
  busy?: boolean;
}) {
  const [activity, setActivity] = useState(ACTIVITIES[0].activity);
  const [tier, setTier] = useState<Tier>("Tier 1");
  const [amountText, setAmountText] = useState("");
  const [tier3Texts, setTier3Texts] = useState<Record<string, string>>({});
  const [tier3Source, setTier3Source] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const unit = getActivity(activity).unit;
  const gases = gasesForActivity(activity);

  function changeActivity(name: string) {
    setActivity(name);
    setTier3Texts({}); // different activity -> different gases
    setErrors([]);
    setMessage("");
  }

  function handleAdd() {
    if (busy) return; // wait until the last calculation has finished
    const newErrors: string[] = [];
    setMessage("");

    const amount = checkNumber(amountText, "Activity data");
    if (amount.error) newErrors.push(amount.error);

    let customFactors: Record<string, number> | undefined;
    if (tier === "Tier 3") {
      customFactors = {};
      for (const gas of gases) {
        const result = checkNumber(tier3Texts[gas], `${gas} factor`, true);
        if (result.error) newErrors.push(result.error);
        else customFactors[gas] = result.value!;
      }
      const sum = Object.values(customFactors).reduce((a, b) => a + b, 0);
      if (newErrors.length === 0 && sum === 0) {
        newErrors.push("At least one Tier 3 emission factor must be greater than zero.");
      }
      if (tier3Source.trim() === "") {
        newErrors.push("Please write the source of your Tier 3 data.");
      }
    }

    setErrors(newErrors);
    if (newErrors.length > 0) return;

    onAdd({
      activity,
      tier,
      amount: amount.value!,
      customFactors,
      customSource: tier === "Tier 3" ? tier3Source.trim() : undefined,
    });
    setAmountText("");
    setMessage(
      `Added ${amount.value!.toLocaleString()} ${unit} of ${activity} (${tier}) and saved it to History.`,
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Activity</label>
        <select
          className={inputClass}
          value={activity}
          onChange={(e) => changeActivity(e.target.value)}
        >
          {ACTIVITIES.map((a) => (
            <option key={a.activity} value={a.activity}>
              {a.activity} (Scope {a.scope})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Tier</label>
        <div className="grid grid-cols-3 gap-2">
          {TIERS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTier(t)}
              className={
                "rounded-lg border px-3 py-2 text-sm font-medium transition " +
                (tier === t
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:border-emerald-400")
              }
            >
              {t}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">{TIER_INFO[tier]}</p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          Activity data (in {unit})
        </label>
        <div className="flex">
          <input
            className={inputClass + " rounded-r-none"}
            placeholder="for example 1000"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <span className="flex items-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-100 px-3 text-sm text-slate-600">
            {unit}
          </span>
        </div>
      </div>

      {tier === "Tier 3" && (
        <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm font-medium text-amber-900">
            Enter your measured emission factors (Tier 3)
          </p>
          {gases.map((gas) => (
            <div key={gas}>
              <label className="mb-1 block text-xs text-slate-700">
                {gas} factor (kg {gas} per {unit})
              </label>
              <input
                className={inputClass}
                value={tier3Texts[gas] ?? ""}
                onChange={(e) => setTier3Texts({ ...tier3Texts, [gas]: e.target.value })}
              />
            </div>
          ))}
          <div>
            <label className="mb-1 block text-xs text-slate-700">
              Source of your measured data
            </label>
            <input
              className={inputClass}
              placeholder="for example: lab test report 2025"
              value={tier3Source}
              onChange={(e) => setTier3Source(e.target.value)}
            />
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-70"
      >
        {busy && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        )}
        {busy ? "Calculating..." : "Add activity"}
      </button>
    </div>
  );
}
