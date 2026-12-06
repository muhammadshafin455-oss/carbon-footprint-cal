/**
 * Calculation logic for the Carbon Footprint Calculator.
 *
 * There is no user interface code here, only the maths, so it can be tested
 * on its own (see calculator.test.ts).
 *
 * Main formula (IPCC Guidelines):
 *   Emission of one gas (kg) = Activity data x Emission factor
 *   CO2e of that gas (kg)    = Emission of the gas (kg) x GWP of the gas
 *   Total CO2e (kg)          = sum of CO2e of all gases
 */
import activitiesData from "@/data/activities.json";
import factorsData from "@/data/emissionFactors.json";
import gwpData from "@/data/gwp.json";
import solutionsData from "@/data/solutions.json";
import sampleData from "@/data/sampleCaseStudy.json";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type Tier = "Tier 1" | "Tier 2" | "Tier 3";
export type Scope = "Scope 1" | "Scope 2" | "Scope 3";

export interface Activity {
  activity: string;
  unit: string;
  scope: number;
  ipcc_sector: string;
  ipcc_code: string;
  ghg_protocol_category: string;
}

export interface EmissionFactor {
  activity: string;
  tier: string;
  gas: string;
  factor: number;
  factor_unit: string;
  source: string;
  year: string;
}

export interface GwpValue {
  gas: string;
  gwp_100: number;
  source: string;
}

/** One activity that the user has added. */
export interface Entry {
  activity: string;
  tier: Tier;
  amount: number;
  customFactors?: Record<string, number>; // only for Tier 3
  customSource?: string; // only for Tier 3
}

export interface ResultRow {
  activity: string;
  tier: Tier;
  amount: number;
  unit: string;
  scope: Scope;
  ipccSector: string;
  co2Kg: number;
  ch4Kg: number;
  n2oKg: number;
  otherGasesKg: number;
  totalKgCo2e: number;
  totalTCo2e: number;
}

export interface FactorUsed extends EmissionFactor {
  gwp: number;
}

// ---------------------------------------------------------------------------
// Data (from the JSON files in src/data)
// ---------------------------------------------------------------------------
export const ACTIVITIES: Activity[] = activitiesData;
export const EMISSION_FACTORS: EmissionFactor[] = factorsData;
export const GWP_VALUES: GwpValue[] = gwpData;
export const SOLUTIONS: { activity: string; solution: string }[] = solutionsData;

export const TIERS: Tier[] = ["Tier 1", "Tier 2", "Tier 3"];
export const SCOPES: Scope[] = ["Scope 1", "Scope 2", "Scope 3"];

export const TIER_INFO: Record<Tier, string> = {
  "Tier 1":
    "Uses IPCC default emission factors. Simplest method, but the HIGHEST uncertainty.",
  "Tier 2":
    "Uses country-specific emission factors. Lower uncertainty than Tier 1.",
  "Tier 3":
    "Uses measured or facility-level data that you enter yourself. Lowest uncertainty.",
};

export function loadSampleCaseStudy(): Entry[] {
  return sampleData.map((row) => ({
    activity: row.activity,
    tier: row.tier as Tier,
    amount: row.amount,
  }));
}

// ---------------------------------------------------------------------------
// Checking user input
// ---------------------------------------------------------------------------
/**
 * Turn text typed by the user into a number.
 * Returns { value } if it is fine, or { error } if not.
 */
export function checkNumber(
  text: string | null | undefined,
  fieldName: string,
  allowZero = false,
): { value?: number; error?: string } {
  if (text === null || text === undefined || text.trim() === "") {
    return { error: `${fieldName} is missing. Please enter a number.` };
  }

  const cleaned = text.trim().replace(/,/g, "");
  const value = Number(cleaned);

  if (Number.isNaN(value)) {
    return { error: `${fieldName} must be a number (you typed '${text}').` };
  }
  if (!Number.isFinite(value)) {
    return { error: `${fieldName} must be a normal number.` };
  }
  if (value < 0) {
    return { error: `${fieldName} cannot be negative.` };
  }
  if (value === 0 && !allowZero) {
    return { error: `${fieldName} must be greater than zero.` };
  }
  return { value };
}

// ---------------------------------------------------------------------------
// Looking things up
// ---------------------------------------------------------------------------
export function getActivity(name: string): Activity {
  const activity = ACTIVITIES.find((a) => a.activity === name);
  if (!activity) throw new Error(`Unknown activity: ${name}`);
  return activity;
}

/** Gases an activity produces (taken from its Tier 1 rows). */
export function gasesForActivity(name: string): string[] {
  return EMISSION_FACTORS.filter(
    (f) => f.activity === name && f.tier === "Tier 1",
  ).map((f) => f.gas);
}

export function getGwp(gas: string): number {
  const row = GWP_VALUES.find((g) => g.gas === gas);
  if (!row) throw new Error(`No GWP value for gas ${gas}. Add it to gwp.json.`);
  return row.gwp_100;
}

/**
 * Emission factors for one activity and tier.
 * Tier 1 and Tier 2 come from emissionFactors.json.
 * Tier 3 uses the factors typed in by the user.
 */
export function getFactors(entry: Entry): EmissionFactor[] {
  if (entry.tier === "Tier 3") {
    if (!entry.customFactors || Object.keys(entry.customFactors).length === 0) {
      throw new Error("Tier 3 needs your own measured emission factors.");
    }
    const unit = getActivity(entry.activity).unit;
    return Object.entries(entry.customFactors).map(([gas, factor]) => ({
      activity: entry.activity,
      tier: "Tier 3",
      gas,
      factor,
      factor_unit: `kg ${gas}/${unit}`,
      source: entry.customSource || "Measured / facility data (entered by user)",
      year: "user data",
    }));
  }

  const rows = EMISSION_FACTORS.filter(
    (f) => f.activity === entry.activity && f.tier === entry.tier,
  );
  if (rows.length === 0) {
    throw new Error(`No ${entry.tier} emission factor found for ${entry.activity}.`);
  }
  return rows;
}

export function isExampleFactor(f: EmissionFactor): boolean {
  return f.source.startsWith("EXAMPLE");
}

// ---------------------------------------------------------------------------
// Calculations
// ---------------------------------------------------------------------------
/** Calculate the emissions of ONE activity entry. */
export function calculateEntry(entry: Entry): {
  row: ResultRow;
  factors: FactorUsed[];
} {
  const info = getActivity(entry.activity);
  const factors = getFactors(entry);

  const row: ResultRow = {
    activity: entry.activity,
    tier: entry.tier,
    amount: entry.amount,
    unit: info.unit,
    scope: `Scope ${info.scope}` as Scope,
    ipccSector: info.ipcc_sector,
    co2Kg: 0,
    ch4Kg: 0,
    n2oKg: 0,
    otherGasesKg: 0,
    totalKgCo2e: 0,
    totalTCo2e: 0,
  };

  const used: FactorUsed[] = [];
  for (const f of factors) {
    const gwp = getGwp(f.gas);
    const gasKg = entry.amount * f.factor; // Emission = Activity data x EF
    const co2eKg = gasKg * gwp; // convert to CO2e with GWP

    if (f.gas === "CO2") row.co2Kg += gasKg;
    else if (f.gas === "CH4") row.ch4Kg += gasKg;
    else if (f.gas === "N2O") row.n2oKg += gasKg;
    else row.otherGasesKg += gasKg;

    row.totalKgCo2e += co2eKg;
    used.push({ ...f, gwp });
  }

  row.totalTCo2e = row.totalKgCo2e / 1000;
  return { row, factors: used };
}

/** Calculate every entry. */
export function calculateAll(entries: Entry[]): {
  results: ResultRow[];
  factorsUsed: FactorUsed[];
} {
  const results: ResultRow[] = [];
  const factorsUsed: FactorUsed[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    const { row, factors } = calculateEntry(entry);
    results.push(row);
    for (const f of factors) {
      const key = `${f.activity}|${f.tier}|${f.gas}|${f.factor}|${f.source}`;
      if (!seen.has(key)) {
        seen.add(key);
        factorsUsed.push(f);
      }
    }
  }
  return { results, factorsUsed };
}

/** Total t CO2e for Scope 1, 2 and 3 (a scope with nothing shows 0). */
export function scopeTotals(results: ResultRow[]): Record<Scope, number> {
  const totals: Record<Scope, number> = { "Scope 1": 0, "Scope 2": 0, "Scope 3": 0 };
  for (const row of results) totals[row.scope] += row.totalTCo2e;
  return totals;
}

/** t CO2e per activity, biggest first. */
export function emissionsByActivity(
  results: ResultRow[],
): { activity: string; tonnes: number }[] {
  const sums: Record<string, number> = {};
  for (const row of results) {
    sums[row.activity] = (sums[row.activity] ?? 0) + row.totalTCo2e;
  }
  return Object.entries(sums)
    .map(([activity, tonnes]) => ({ activity, tonnes }))
    .sort((a, b) => b.tonnes - a.tonnes);
}

/** The hotspot is the activity with the biggest share of total emissions. */
export function findHotspot(
  results: ResultRow[],
): { activity: string; tonnes: number; share: number } | null {
  const byActivity = emissionsByActivity(results);
  const total = byActivity.reduce((sum, a) => sum + a.tonnes, 0);
  if (total <= 0) return null;
  const top = byActivity[0];
  return { activity: top.activity, tonnes: top.tonnes, share: (top.tonnes / total) * 100 };
}

/** Reduction ideas for one activity. */
export function getSolutions(activity: string): string[] {
  return SOLUTIONS.filter((s) => s.activity === activity).map((s) => s.solution);
}
