import { describe, expect, test } from "vitest";
import { compareValues, nextSort, sortRows } from "./sort";
import type { Column } from "../types";

interface Row {
  id: number;
  name?: string | null;
  price?: number | null;
  joined?: Date;
  active?: boolean;
}

const cols: Column<Row>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "price", header: "Price", sortable: true },
  { key: "joined", header: "Joined", sortable: true },
  { key: "active", header: "Active", sortable: true },
];
const ids = (rows: Row[]) => rows.map((r) => r.id);

describe("compareValues", () => {
  test("numbers compare numerically, not as text", () => {
    expect([10, 9, 100].sort(compareValues)).toEqual([9, 10, 100]);
  });

  test("text compares naturally and ignores case", () => {
    expect(["Item 10", "item 2", "Item 1"].sort(compareValues)).toEqual(["Item 1", "item 2", "Item 10"]);
  });

  test("dates compare by time, booleans false first", () => {
    const a = new Date("2024-01-01");
    const b = new Date("2025-01-01");
    expect(compareValues(a, b)).toBeLessThan(0);
    expect([true, false].sort(compareValues)).toEqual([false, true]);
  });
});

describe("nextSort", () => {
  test("cycles ascending → descending → unsorted, and a new column starts ascending", () => {
    expect(nextSort(null, "name")).toEqual({ key: "name", direction: "asc" });
    expect(nextSort({ key: "name", direction: "asc" }, "name")).toEqual({ key: "name", direction: "desc" });
    expect(nextSort({ key: "name", direction: "desc" }, "name")).toBeNull();
    expect(nextSort({ key: "name", direction: "desc" }, "price")).toEqual({ key: "price", direction: "asc" });
  });
});

describe("sortRows", () => {
  const rows: Row[] = [
    { id: 1, name: "Charlie", price: 30 },
    { id: 2, name: null, price: 10 },
    { id: 3, name: "alice", price: null },
    { id: 4, name: "Bob", price: 20 },
    { id: 5, name: "", price: 5 },
  ];

  test("sorts ascending and descending, with empty values last in both", () => {
    expect(ids(sortRows(rows, cols, { key: "name", direction: "asc" }))).toEqual([3, 4, 1, 2, 5]);
    expect(ids(sortRows(rows, cols, { key: "name", direction: "desc" }))).toEqual([1, 4, 3, 2, 5]);
    expect(ids(sortRows(rows, cols, { key: "price", direction: "asc" }))).toEqual([5, 2, 4, 1, 3]);
    expect(ids(sortRows(rows, cols, { key: "price", direction: "desc" }))).toEqual([1, 4, 2, 5, 3]);
  });

  test("does not change the input array", () => {
    const copy = [...rows];
    sortRows(rows, cols, { key: "price", direction: "asc" });
    expect(rows).toEqual(copy);
  });

  test("returns rows unchanged (as a copy) when unsorted or the column is unknown", () => {
    expect(ids(sortRows(rows, cols, null))).toEqual([1, 2, 3, 4, 5]);
    expect(ids(sortRows(rows, cols, { key: "missing", direction: "asc" }))).toEqual([1, 2, 3, 4, 5]);
    expect(sortRows(rows, cols, null)).not.toBe(rows);
  });

  test("is stable: equal values keep their original order", () => {
    const tied: Row[] = [
      { id: 1, price: 5 },
      { id: 2, price: 1 },
      { id: 3, price: 5 },
      { id: 4, price: 5 },
    ];
    expect(ids(sortRows(tied, cols, { key: "price", direction: "asc" }))).toEqual([2, 1, 3, 4]);
  });

  test("uses a column's sortFn, reversed for descending", () => {
    const byLength: Column<Row>[] = [
      { key: "name", header: "Name", sortable: true, sortFn: (a, b) => (a.name ?? "").length - (b.name ?? "").length },
    ];
    const named: Row[] = [
      { id: 1, name: "ccc" },
      { id: 2, name: "a" },
      { id: 3, name: "bb" },
    ];
    expect(ids(sortRows(named, byLength, { key: "name", direction: "asc" }))).toEqual([2, 3, 1]);
    expect(ids(sortRows(named, byLength, { key: "name", direction: "desc" }))).toEqual([1, 3, 2]);
  });

  test("sorts dates and booleans", () => {
    const people: Row[] = [
      { id: 1, joined: new Date("2025-03-01"), active: true },
      { id: 2, joined: new Date("2023-01-01"), active: false },
      { id: 3, joined: new Date("2024-06-15"), active: true },
    ];
    expect(ids(sortRows(people, cols, { key: "joined", direction: "asc" }))).toEqual([2, 3, 1]);
    expect(ids(sortRows(people, cols, { key: "active", direction: "asc" }))).toEqual([2, 1, 3]);
  });
});
