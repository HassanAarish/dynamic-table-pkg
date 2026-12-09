/** The rows a page shows, counted from 1: "Showing {from}–{to} of {total}". */
export interface PaginationSummary {
  /** First row on the page, or 0 when the page has no rows. */
  from: number;
  /** Last row on the page (never more than `total`), or 0 when the page has no rows. */
  to: number;
  /** Rows across all pages. */
  total: number;
  /** The current page, counted from 1. */
  page: number;
  /** Rows per page. */
  pageSize: number;
}

/** Which rows `page` covers, capped at `total` on the last (partial) page. */
export function getSummary(page: number, pageSize: number, total: number): PaginationSummary {
  const safeTotal = Math.max(0, total);
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, safeTotal);
  // No rows on this page: an empty table, or a page past the end
  if (pageSize <= 0 || page < 1 || first > last) return { from: 0, to: 0, total: safeTotal, page, pageSize };
  return { from: first, to: last, total: safeTotal, page, pageSize };
}

/** "Showing 1–25 of 312", "Showing 7 of 7" for a single row, or "Showing 0 of 0". */
export function formatSummary({ from, to, total }: PaginationSummary): string {
  if (from === 0) return `Showing 0 of ${total}`;
  if (from === to) return `Showing ${from} of ${total}`;
  return `Showing ${from}–${to} of ${total}`;
}
