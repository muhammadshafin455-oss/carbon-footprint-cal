/**
 * Tests for the calculation history.  Run with:   npm test
 */
import { describe, expect, it } from "vitest";
import { MAX_HISTORY, addToHistory, makeRecord, type HistoryRecord } from "./history";

const diesel = (amount: number) =>
  makeRecord({ activity: "Diesel (generator/boiler)", tier: "Tier 1", amount });

describe("Calculation history", () => {
  it("saves the result of the calculation", () => {
    const record = diesel(1000);
    expect(record.unit).toBe("litre");
    expect(record.scope).toBe("Scope 1");
    expect(record.totalTCo2e).toBeCloseTo((2677 + 0.1084 * 28 + 0.02167 * 265) / 1000);
  });

  it("puts the newest calculation first", () => {
    let history: HistoryRecord[] = [];
    history = addToHistory(history, diesel(1));
    history = addToHistory(history, diesel(2));
    expect(history.map((r) => r.entry.amount)).toEqual([2, 1]);
  });

  it(`keeps only the latest ${MAX_HISTORY} calculations`, () => {
    let history: HistoryRecord[] = [];
    for (let i = 1; i <= 25; i++) history = addToHistory(history, diesel(i));

    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0].entry.amount).toBe(25); // newest
    expect(history[MAX_HISTORY - 1].entry.amount).toBe(6); // 1 to 5 were removed
  });
});
