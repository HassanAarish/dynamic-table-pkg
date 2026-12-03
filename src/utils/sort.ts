import type { Column, SortState } from "../types";

const isEmpty = (value: unknown): boolean =>
  value === null || value === undefined || value === "" || (typeof value === "number" && Number.isNaN(value));

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/**
 * Ascending comparison of two non-empty cell values: numbers numerically, dates by time,
 * booleans false before true, and everything else as text in natural order
 * ("Item 2" before "Item 10", case-insensitive).
 */
export function compareValues(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}

/** Next sort when a header is clicked: ascending → descending → unsorted; another column starts ascending. */
export function nextSort(current: SortState | null, key: string): SortState | null {
  if (!current || current.key !== key) return { key, direction: "asc" };
  if (current.direction === "asc") return { key, direction: "desc" };
  return null;
}

/**
 * Returns a sorted copy of `rows` (the input is not changed). The sort is stable, so rows
 * that compare equal keep their original order. With the default comparison, empty values
 * always come last, in both directions.
 */
export function sortRows<T>(rows: readonly T[], columns: readonly Column<T>[], sort: SortState | null): T[] {
  if (!sort) return [...rows];
  const column = columns.find((c) => c.key === sort.key);
  if (!column) return [...rows];
  const sign = sort.direction === "asc" ? 1 : -1;

  if (column.sortFn) {
    const sortFn = column.sortFn;
    return [...rows].sort((a, b) => sign * sortFn(a, b));
  }

  const valueOf = (row: T) => (row as Record<string, unknown>)?.[sort.key];
  return [...rows].sort((a, b) => {
    const va = valueOf(a);
    const vb = valueOf(b);
    const ea = isEmpty(va);
    const eb = isEmpty(vb);
    if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1; // empty values last, whatever the direction
    return sign * compareValues(va, vb);
  });
}
