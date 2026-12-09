import { describe, expect, test } from "vitest";
import { formatSummary, getSummary } from "./summary";

describe("getSummary", () => {
  test("a full page", () => {
    expect(getSummary(1, 25, 312)).toEqual({ from: 1, to: 25, total: 312, page: 1, pageSize: 25 });
    expect(getSummary(3, 25, 312)).toMatchObject({ from: 51, to: 75 });
  });

  test("the last, partial page is capped at the total", () => {
    expect(getSummary(13, 25, 312)).toMatchObject({ from: 301, to: 312 });
  });

  test("no rows", () => {
    expect(getSummary(1, 25, 0)).toMatchObject({ from: 0, to: 0, total: 0 });
  });

  test("a page past the end has no rows", () => {
    expect(getSummary(99, 25, 312)).toMatchObject({ from: 0, to: 0, total: 312 });
  });

  test("invalid page or page size has no rows", () => {
    expect(getSummary(0, 25, 312)).toMatchObject({ from: 0, to: 0 });
    expect(getSummary(1, 0, 312)).toMatchObject({ from: 0, to: 0 });
  });
});

describe("formatSummary", () => {
  test.each([
    [getSummary(1, 25, 312), "Showing 1–25 of 312"],
    [getSummary(13, 25, 312), "Showing 301–312 of 312"],
    [getSummary(2, 25, 26), "Showing 26 of 26"],
    [getSummary(1, 25, 0), "Showing 0 of 0"],
    [getSummary(99, 25, 312), "Showing 0 of 312"],
  ])("%o → %s", (summary, text) => {
    expect(formatSummary(summary)).toBe(text);
  });
});
