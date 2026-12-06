/**
 * Calculation history.
 *
 * Every activity the user adds is saved as one "calculation" in the browser's
 * localStorage, so it is still there after the page is refreshed.
 * Only the latest MAX_HISTORY calculations are kept: when a new one is added
 * and the list is full, the oldest one is removed.
 */
import { useSyncExternalStore } from "react";
import { calculateEntry, type Entry, type Scope } from "@/lib/calculator";

export const MAX_HISTORY = 20;
const STORAGE_KEY = "carbon-calculator-history";

export interface HistoryRecord {
  id: string;
  savedAt: string; // date and time as ISO text, e.g. 2026-12-06T10:30:00.000Z
  entry: Entry; // what the user entered (so it can be added again)
  unit: string;
  scope: Scope;
  totalTCo2e: number;
}

// ---------------------------------------------------------------------------
// Pure functions (tested in history.test.ts)
// ---------------------------------------------------------------------------
/** Put the new record first and keep only the latest MAX_HISTORY records. */
export function addToHistory(history: HistoryRecord[], record: HistoryRecord): HistoryRecord[] {
  return [record, ...history].slice(0, MAX_HISTORY);
}

/** Turn an entry into a history record (runs the calculation). */
export function makeRecord(entry: Entry, now: Date = new Date()): HistoryRecord {
  const { row } = calculateEntry(entry);
  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: now.toISOString(),
    entry,
    unit: row.unit,
    scope: row.scope,
    totalTCo2e: row.totalTCo2e,
  };
}

// ---------------------------------------------------------------------------
// Reading and writing localStorage
// ---------------------------------------------------------------------------
const EMPTY: HistoryRecord[] = [];
let cache: HistoryRecord[] | null = null;
const listeners = new Set<() => void>();

function readStorage(): HistoryRecord[] {
  if (cache === null) {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      cache = Array.isArray(saved) ? saved.slice(0, MAX_HISTORY) : [];
    } catch {
      cache = []; // broken or blocked storage: start with an empty history
    }
  }
  return cache!;
}

function writeStorage(history: HistoryRecord[]) {
  cache = history;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // storage full or blocked: the history still works until the page is closed
  }
  listeners.forEach((listener) => listener());
}

/** Save one new calculation. */
export function recordCalculation(entry: Entry) {
  writeStorage(addToHistory(readStorage(), makeRecord(entry)));
}

/** Delete the whole history. */
export function clearHistory() {
  writeStorage([]);
}

/** React hook: the current history, newest first. Re-renders when it changes. */
export function useHistory(): HistoryRecord[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readStorage, // in the browser
    () => EMPTY, // on the server there is no localStorage
  );
}
