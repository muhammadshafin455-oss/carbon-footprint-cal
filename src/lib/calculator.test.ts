/**
 * Automatic tests for calculator.ts.  Run with:   npm test
 */
import { describe, expect, it } from "vitest";
import {
  ACTIVITIES,
  calculateAll,
  calculateEntry,
  checkNumber,
  findHotspot,
  getFactors,
  getGwp,
  getSolutions,
  loadSampleCaseStudy,
  scopeTotals,
  type Entry,
} from "./calculator";

const entry = (activity: string, tier: Entry["tier"], amount: number): Entry => ({
  activity,
  tier,
  amount,
});

describe("Formula: Emission = Activity data x Emission factor, then x GWP", () => {
  it("diesel Tier 1: each gas and the CO2e total", () => {
    const { row } = calculateEntry(entry("Diesel (generator/boiler)", "Tier 1", 1000));
    expect(row.co2Kg).toBeCloseTo(1000 * 2.677, 6);
    expect(row.ch4Kg).toBeCloseTo(1000 * 0.0001084, 8);
    expect(row.n2oKg).toBeCloseTo(1000 * 0.00002167, 8);
    const expected = 2677 + 0.1084 * 28 + 0.02167 * 265; // AR5 GWP: CH4 28, N2O 265
    expect(row.totalKgCo2e).toBeCloseTo(expected, 6);
    expect(row.totalTCo2e).toBeCloseTo(expected / 1000, 9);
    expect(row.scope).toBe("Scope 1");
  });

  it("refrigerant uses the HFC-134a GWP", () => {
    const { row } = calculateEntry(entry("Refrigerant leakage (R-134a)", "Tier 1", 10));
    expect(row.otherGasesKg).toBeCloseTo(10);
    expect(row.totalKgCo2e).toBeCloseTo(10 * 1300);
  });

  it("electricity is Scope 2", () => {
    const { row } = calculateEntry(entry("Grid electricity", "Tier 2", 1000));
    expect(row.scope).toBe("Scope 2");
    expect(row.totalKgCo2e).toBeCloseTo(1000 * 0.42);
  });

  it("landfill waste is Scope 3 methane", () => {
    const { row } = calculateEntry(entry("Waste sent to landfill", "Tier 1", 1000));
    expect(row.scope).toBe("Scope 3");
    expect(row.ch4Kg).toBeCloseTo(30);
    expect(row.totalKgCo2e).toBeCloseTo(30 * 28);
  });

  it("Tier 3 uses the factors typed in by the user", () => {
    const { row, factors } = calculateEntry({
      activity: "Diesel (generator/boiler)",
      tier: "Tier 3",
      amount: 100,
      customFactors: { CO2: 2.5, CH4: 0.001, N2O: 0 },
      customSource: "Lab report",
    });
    expect(row.totalKgCo2e).toBeCloseTo(100 * 2.5 + 100 * 0.001 * 28);
    expect(factors[0].source).toBe("Lab report");
  });

  it("Tier 3 without factors gives an error", () => {
    expect(() => calculateEntry(entry("Diesel (generator/boiler)", "Tier 3", 100))).toThrow();
  });
});

describe("Input checks (wrong or missing input must give an error)", () => {
  it.each(["", "   ", "abc", "-5", "0", "NaN", "Infinity"])("rejects '%s'", (text) => {
    const result = checkNumber(text, "Amount");
    expect(result.value).toBeUndefined();
    expect(result.error).toBeTruthy();
  });

  it("rejects missing input", () => {
    expect(checkNumber(undefined, "Amount").error).toBeTruthy();
  });

  it("accepts good input", () => {
    expect(checkNumber("1,200.5", "Amount")).toEqual({ value: 1200.5 });
    expect(checkNumber("0", "Factor", true)).toEqual({ value: 0 });
  });
});

describe("Scopes, hotspot and solutions", () => {
  it("scope totals always has all three scopes", () => {
    const { results } = calculateAll([entry("Grid electricity", "Tier 1", 100)]);
    const totals = scopeTotals(results);
    expect(Object.keys(totals)).toEqual(["Scope 1", "Scope 2", "Scope 3"]);
    expect(totals["Scope 1"]).toBe(0);
    expect(totals["Scope 2"]).toBeCloseTo(48 / 1000);
  });

  it("hotspot is the biggest activity", () => {
    const { results } = calculateAll([
      entry("Grid electricity", "Tier 1", 100), // 48 kg
      entry("Refrigerant leakage (R-134a)", "Tier 1", 1), // 1300 kg
    ]);
    const hotspot = findHotspot(results)!;
    expect(hotspot.activity).toBe("Refrigerant leakage (R-134a)");
    expect(hotspot.share).toBeCloseTo((1300 / 1348) * 100);
  });

  it("the same activity added twice is added together for the hotspot", () => {
    const { results } = calculateAll([
      entry("Grid electricity", "Tier 1", 1000), // 480 kg
      entry("Grid electricity", "Tier 1", 1000), // 480 kg -> 960 kg together
      entry("Refrigerant leakage (R-134a)", "Tier 1", 0.5), // 650 kg
    ]);
    expect(findHotspot(results)!.activity).toBe("Grid electricity");
  });
});

describe("Data files are complete", () => {
  it.each(ACTIVITIES.map((a) => a.activity))(
    "%s has Tier 1 + Tier 2 factors with source, year, unit, GWP and solutions",
    (activity) => {
      for (const tier of ["Tier 1", "Tier 2"] as const) {
        for (const f of getFactors(entry(activity, tier, 1))) {
          expect(getGwp(f.gas)).toBeGreaterThan(0);
          expect(f.source.trim()).not.toBe("");
          expect(f.year.trim()).not.toBe("");
          expect(f.factor_unit.trim()).not.toBe("");
        }
      }
      expect(getSolutions(activity).length).toBeGreaterThan(0);
    },
  );
});

describe("Sample case study: textile mill (hand calculation in docs/case_study.md)", () => {
  it("matches the hand calculation", () => {
    const { results } = calculateAll(loadSampleCaseStudy());
    const totals = scopeTotals(results);

    const diesel = 20000 * 2.677 + 20000 * 0.0001084 * 28 + 20000 * 0.00002167 * 265;
    const gas = 150000 * 1.931 + 150000 * 0.00003442 * 28 + 150000 * 0.000003442 * 265;
    const petrol = 8000 * 2.272 + 8000 * 0.001082 * 28 + 8000 * 0.0001049 * 265;
    const refrigerant = 25 * 1300;
    const electricity = 1200000 * 0.42;
    const waste = 30000 * 0.03 * 28;

    expect(totals["Scope 1"]).toBeCloseTo((diesel + gas + petrol + refrigerant) / 1000, 6);
    expect(totals["Scope 2"]).toBeCloseTo(electricity / 1000, 6);
    expect(totals["Scope 3"]).toBeCloseTo(waste / 1000, 6);
    expect(findHotspot(results)!.activity).toBe("Grid electricity");
  });
});
