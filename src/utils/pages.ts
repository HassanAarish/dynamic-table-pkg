/** Stands for two or more hidden page numbers. */
export const DOTS = "...";

/**
 * The page numbers to show, with `DOTS` for the gaps. The result always has the same length
 * when there are more pages than slots (`siblingCount * 2 + 5`), so the buttons don't shift
 * as you move, and `DOTS` never hides a single page: that page's number is shown instead.
 *
 * With 13 pages and siblingCount 1:
 *   page 1  → 1 2 3 4 5 … 13
 *   page 7  → 1 … 6 7 8 … 13
 *   page 13 → 1 … 9 10 11 12 13
 */
export function generatePages(current: number, total: number, siblingCount = 1): (number | typeof DOTS)[] {
  const siblings = Math.max(0, Math.floor(siblingCount));
  const slots = siblings * 2 + 5; // first, last, current, siblings, and two gaps
  if (total <= slots) return Array.from({ length: Math.max(0, total) }, (_, i) => i + 1);

  const page = Math.min(Math.max(current, 1), total);
  const leftSibling = Math.max(page - siblings, 1);
  const rightSibling = Math.min(page + siblings, total);
  // A gap must hide at least two pages, or it would only replace one number with "…".
  const showLeftDots = leftSibling > 3;
  const showRightDots = rightSibling < total - 2;
  const edgeCount = siblings * 2 + 3; // numbers shown next to a single gap
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

  if (!showLeftDots) return [...range(1, edgeCount), DOTS, total];
  if (!showRightDots) return [1, DOTS, ...range(total - edgeCount + 1, total)];
  return [1, DOTS, ...range(leftSibling, rightSibling), DOTS, total];
}
