import { describe, expect, test } from "vitest";
import { DOTS, generatePages } from "./pages";

const show = (current: number, total: number, siblings = 1) =>
  generatePages(current, total, siblings)
    .map((p) => (p === DOTS ? "…" : p))
    .join(" ");

describe("generatePages", () => {
  test("the examples from issue #31 (13 pages, siblingCount 1)", () => {
    expect(show(1, 13)).toBe("1 2 3 4 5 … 13");
    expect(show(2, 13)).toBe("1 2 3 4 5 … 13");
    expect(show(3, 13)).toBe("1 2 3 4 5 … 13");
    expect(show(4, 13)).toBe("1 2 3 4 5 … 13");
    expect(show(5, 13)).toBe("1 … 4 5 6 … 13");
    expect(show(7, 13)).toBe("1 … 6 7 8 … 13");
    expect(show(9, 13)).toBe("1 … 8 9 10 … 13");
    expect(show(10, 13)).toBe("1 … 9 10 11 12 13");
    expect(show(13, 13)).toBe("1 … 9 10 11 12 13");
  });

  test("shows every page when they fit", () => {
    expect(show(1, 1)).toBe("1");
    expect(show(4, 7)).toBe("1 2 3 4 5 6 7");
    expect(show(1, 0)).toBe("");
  });

  for (const siblings of [0, 1, 2, 3]) {
    describe(`siblingCount ${siblings}`, () => {
      const slots = siblings * 2 + 5;

      test("every page shows the same number of items once there are more pages than slots", () => {
        for (let total = slots + 1; total <= slots + 12; total++) {
          for (let page = 1; page <= total; page++) {
            expect(generatePages(page, total, siblings), `page ${page} of ${total}`).toHaveLength(slots);
          }
        }
      });

      test("… never replaces a single page, and pages are in order without repeats", () => {
        for (let total = 1; total <= slots + 12; total++) {
          for (let page = 1; page <= total; page++) {
            const items = generatePages(page, total, siblings);
            const numbers = items.filter((p): p is number => p !== DOTS);
            expect(numbers, `page ${page} of ${total}`).toEqual([...numbers].sort((a, b) => a - b));
            expect(new Set(numbers).size).toBe(numbers.length);
            items.forEach((item, i) => {
              if (item !== DOTS) return;
              const before = items[i - 1] as number;
              const after = items[i + 1] as number;
              expect(after - before - 1, `gap after ${before} on page ${page} of ${total}`).toBeGreaterThanOrEqual(2);
            });
          }
        }
      });

      test("the first, last and current page, and the current page's siblings, are always shown", () => {
        for (let total = 1; total <= slots + 12; total++) {
          for (let page = 1; page <= total; page++) {
            const numbers = generatePages(page, total, siblings);
            for (let p = Math.max(1, page - siblings); p <= Math.min(total, page + siblings); p++) {
              expect(numbers, `page ${page} of ${total}`).toContain(p);
            }
            expect(numbers).toContain(1);
            expect(numbers).toContain(total);
          }
        }
      });
    });
  }

  test("a current page out of range is treated as the nearest page", () => {
    expect(show(99, 13)).toBe(show(13, 13));
    expect(show(0, 13)).toBe(show(1, 13));
  });
});
