import type { PaginationSummary } from "../utils/summary";

export type { PaginationSummary };

export type SortDirection = "asc" | "desc";

/** Which column the table is sorted by, and in which direction. */
export interface SortState {
  key: string;
  direction: SortDirection;
}

export interface Column<T = any> {
  key: string;
  header: string;
  render?: (row: T, index: number) => React.ReactNode;
  /** Let users sort the table by this column by clicking its header. */
  sortable?: boolean;
  /**
   * Custom ascending comparison for client-side sorting (the table reverses it for
   * descending). By default, `row[key]` values are compared: numbers numerically, text
   * naturally ("Item 2" before "Item 10"), dates by time, and empty values last.
   */
  sortFn?: (a: T, b: T) => number;
  /** Horizontal alignment of the header and cells, e.g. "right" for numbers. Default: left. */
  align?: "left" | "center" | "right";
  /** Width of the column, e.g. 120 (pixels) or "20%". */
  width?: string | number;
  /** Extra classes for the header cell and every body cell of this column. */
  className?: string;
  /** Extra classes for the header cell only. */
  headerClassName?: string;
  /** Extra classes for the body cells only, or a function returning them for each row. */
  cellClassName?: string | ((row: T, index: number) => string | undefined);
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  /** Show the rows-per-page selector (default true). It also needs `onPageSizeChange` and some `pageSizeOptions`. */
  showPageSizeSelector?: boolean;
  /** Rows across all pages. Needed for the summary. */
  totalCount?: number;
  /** Show "Showing 1–25 of 312" (default false). Needs `pageSize` and `totalCount`. */
  showSummary?: boolean;
  /** Custom summary content, e.g. for other wording or languages. Shows the summary. */
  renderSummary?: (summary: PaginationSummary) => React.ReactNode;
  siblingCount?: number; // for ellipsis logic
  className?: string;
}

export interface DynamicTableProps<T = any> {
  columns: Column<T>[];
  // Client‑side: pass all data
  data?: T[];
  // Server‑side: pass a fetch function. `sort` is the current sort (null when unsorted);
  // sort the rows on your server accordingly.
  fetchData?: (
    page: number,
    pageSize: number,
    sort: SortState | null
  ) => Promise<{ rows: T[]; totalCount: number }>;
  /**
   * With `fetchData`: change this value (e.g. increment a number) to load the current page
   * again, keeping the page, page size and sort. Use it after the app changes the data, such
   * as adding or deleting a row. A new `fetchData` instead goes back to page 1.
   */
  reloadKey?: unknown;
  // Row identity
  /**
   * The field that identifies each row, used as the row's React key, e.g. "_id" for
   * MongoDB documents. Defaults to "id"; rows without it are keyed by their position.
   */
  rowKey?: keyof T & string;
  /** Returns each row's React key. Takes priority over `rowKey`. */
  getRowKey?: (row: T, index: number) => React.Key;
  // Rows
  /**
   * Makes rows clickable: called when a row is clicked, or focused and Enter or Space is
   * pressed. Clicks on links, buttons and inputs inside the row don't call it.
   */
  onRowClick?: (
    row: T,
    index: number,
    event: React.MouseEvent<HTMLTableRowElement> | React.KeyboardEvent<HTMLTableRowElement>
  ) => void;
  /** Extra classes for each row, or a function returning them, e.g. to highlight a selected row. */
  rowClassName?: string | ((row: T, index: number) => string | undefined);
  /** Any other attributes for each row, such as data attributes or aria-selected. */
  getRowProps?: (row: T, index: number) => React.HTMLAttributes<HTMLTableRowElement>;
  // Sorting
  /** The sort to start with, e.g. { key: "name", direction: "asc" }. */
  defaultSort?: SortState;
  /**
   * Controlled sort (`null` for unsorted): the table shows it, and header clicks only call
   * `onSortChange`.
   */
  sort?: SortState | null;
  /** Called when the user changes the sort; `null` means unsorted. */
  onSortChange?: (sort: SortState | null) => void;
  // Pagination options
  /** The page shown first. Ignored when `page` is given. */
  initialPage?: number;
  /**
   * Controlled page: the table shows this page, and page or page size changes only call
   * `onPageChange` / `onPageSizeChange`. With it, `pageSize` is controlled too.
   */
  page?: number;
  /** Rows per page: the initial value, or the current one when `page` is given. */
  pageSize?: number;
  /**
   * With `data`: the total number of rows across all pages. `data` is then just the
   * current page's rows, already sorted, and is shown as given.
   */
  totalCount?: number;
  pageSizeOptions?: number[];
  /** Show the rows-per-page selector (default true). An empty `pageSizeOptions` hides it too. */
  showPageSizeSelector?: boolean;
  /** Show "Showing 1–25 of 312" in the pagination bar (default false). */
  showSummary?: boolean;
  /** Custom summary content, e.g. for other wording or languages. Shows the summary. */
  renderSummary?: (summary: PaginationSummary) => React.ReactNode;
  // Visual
  loading?: boolean; // external loading state for server‑side
  className?: string;
  tableClassName?: string;
  paginationClassName?: string;
  // Server-side error handling
  onError?: (error: unknown) => void;
  renderError?: (error: unknown, retry: () => void) => React.ReactNode;
  // Empty state
  /** Text shown when there are no rows, instead of "No data available". */
  emptyMessage?: React.ReactNode;
  /** Custom content for the empty row, e.g. with a "Clear filters" button. Takes priority over `emptyMessage`. */
  renderEmpty?: () => React.ReactNode;
  // Callbacks
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}
