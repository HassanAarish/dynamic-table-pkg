import { useState, useEffect, useRef, useMemo } from "react";
import type { DynamicTableProps, SortState } from "../../types";
import { Pagination } from "../Pagination/Pagination";
import { nextSort, sortRows } from "../../utils/sort";
import { getKeyForRow } from "../../utils/rowKey";
import { findPropProblems, isDevelopment } from "../../utils/devWarnings";
import { hasTextSelection, isInsideInteractive } from "../../utils/rowClick";

/** Arrow showing a column's sort direction (both arrows, dimmed, when not sorted by it). */
/** Joins class names, skipping empty ones. */
const classNames = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

function SortIcon({ direction }: { direction: "asc" | "desc" | null }) {
  return (
    <svg className="dt-sort-icon" data-direction={direction ?? "none"} viewBox="0 0 10 14" aria-hidden="true">
      <path d="M5 1 L9 5.5 H1 Z" opacity={direction === "desc" ? 0.25 : 1} />
      <path d="M5 13 L1 8.5 H9 Z" opacity={direction === "asc" ? 0.25 : 1} />
    </svg>
  );
}

export function DynamicTable<T>({
  columns: columnsProp,
  data: dataProp,
  fetchData,
  reloadKey,
  initialPage = 1,
  page: controlledPage,
  totalCount: manualTotalCount,
  pageSize: pageSizeProp = 10,
  pageSizeOptions = [5, 10, 20, 50],
  showPageSizeSelector = true,
  showSummary = false,
  renderSummary,
  loading: externalLoading,
  className,
  tableClassName,
  paginationClassName,
  onPageChange,
  onPageSizeChange,
  onError,
  renderError,
  defaultSort,
  sort: controlledSort,
  onSortChange,
  rowKey,
  getRowKey,
  onRowClick,
  rowClassName,
  getRowProps,
  emptyMessage,
  renderEmpty,
}: DynamicTableProps<T>) {
  // Development warnings already logged by this table, so each appears once. They're
  // checked while rendering, so they come before anything bad props could break.
  const warnedRef = useRef<Set<string>>(new Set());
  if (isDevelopment()) {
    const problems = findPropProblems({ columns: columnsProp, data: dataProp, fetchData, defaultSort, sort: controlledSort });
    for (const problem of problems) {
      if (warnedRef.current.has(problem)) continue;
      warnedRef.current.add(problem);
      console.warn(problem);
    }
  }
  // Columns or data that aren't arrays (warned about above) show an empty table instead of crashing.
  const columns = Array.isArray(columnsProp) ? columnsProp : [];
  const data = dataProp === undefined || Array.isArray(dataProp) ? dataProp : [];

  // `page` and `sort` props make the table controlled: it shows them as given and only
  // reports changes. Otherwise it keeps its own state, starting from the initial props.
  const isPageControlled = controlledPage !== undefined;
  const isSortControlled = controlledSort !== undefined;
  // `data` plus `totalCount`: the app already paged (and sorted) the rows; show them as given.
  const isManual = data !== undefined && manualTotalCount !== undefined && !fetchData;

  const [pageState, setPageState] = useState(initialPage);
  const [pageSizeState, setPageSizeState] = useState(pageSizeProp);
  // Rows and total count loaded by `fetchData` (server-side mode only)
  const [serverRows, setServerRows] = useState<T[]>([]);
  const [serverTotalCount, setServerTotalCount] = useState(0);
  // Whether fetchData has returned a page yet, so the summary doesn't show "0 of 0" first
  const [hasServerResult, setHasServerResult] = useState(false);
  const [loading, setLoading] = useState(false);
  // Keep failure presence separate from its value: promises can reject with null.
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [sortState, setSortState] = useState<SortState | null>(defaultSort ?? null);
  const onErrorRef = useRef(onError);

  // A new `fetchData` (e.g. for a new search) means new results: go back to page 1, as a
  // sort change does. This happens while rendering, before the fetch effect runs, so the
  // old page is never requested from the new function. A controlled page is the parent's.
  // (Functions in state need the updater form, or React would call them.)
  const [lastFetchData, setLastFetchData] = useState(() => fetchData);
  const [notifyPageReset, setNotifyPageReset] = useState(false);
  if (fetchData !== lastFetchData) {
    setLastFetchData(() => fetchData);
    if (!isPageControlled && pageState !== 1) {
      setPageState(1);
      setNotifyPageReset(true);
    }
  }

  useEffect(() => {
    if (!notifyPageReset) return;
    setNotifyPageReset(false);
    onPageChange?.(1);
  }, [notifyPageReset]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const page = isPageControlled ? controlledPage : pageState;
  const pageSize = isPageControlled ? pageSizeProp : pageSizeState;
  // Compare by value, so a parent passing a new but equal sort object doesn't refetch.
  const rawSort = isSortControlled ? controlledSort : sortState;
  const sortKey = rawSort?.key;
  const sortDirection = rawSort?.direction;
  const sort = useMemo<SortState | null>(
    () => (sortKey !== undefined && sortDirection ? { key: sortKey, direction: sortDirection } : null),
    [sortKey, sortDirection]
  );

  const totalCount = isManual ? manualTotalCount : data ? data.length : serverTotalCount;
  const totalPages = Math.ceil(totalCount / pageSize);

  // If the data shrinks (e.g. after filtering) and the current page no longer
  // exists, show the last page that does instead of an empty table. A controlled
  // page is the parent's to change.
  const currentPage = !isPageControlled && totalPages > 0 ? Math.min(page, totalPages) : page;

  useEffect(() => {
    if (!isPageControlled && currentPage !== page) {
      setPageState(currentPage);
      onPageChange?.(currentPage);
    }
  }, [isPageControlled, currentPage, page]);

  // Server-side fetching. `retryCount` (the error state's Retry) and `reloadKey` (the app's
  // own reload) load the same page again.
  useEffect(() => {
    if (!fetchData) {
      setFailure(null);
      setLoading(false);
      return;
    }

    // Ignore responses that arrive after page/pageSize/sort/fetchData have changed,
    // so a slow earlier request can't overwrite newer data.
    let isStale = false;
    setLoading(true);
    setFailure(null);

    Promise.resolve()
      .then(() => fetchData(page, pageSize, sort))
      .then((result) => {
        if (isStale) return;
        setServerRows(result?.rows ?? []);
        setServerTotalCount(result?.totalCount ?? 0);
        setHasServerResult(true);
      })
      .catch((error) => {
        if (isStale) return;
        setServerRows([]);
        setFailure({ error });
        onErrorRef.current?.(error);
      })
      .finally(() => {
        if (!isStale) setLoading(false);
      });

    return () => {
      isStale = true;
    };
  }, [fetchData, page, pageSize, sort, retryCount, reloadKey]);

  // Client-side: sort all rows first, then take the current page.
  const sortedData = useMemo(
    () => (data && !isManual ? sortRows(data, columns, sort) : undefined),
    [data, isManual, columns, sort]
  );

  const displayData = isManual
    ? data
    : sortedData
      ? sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize)
      : serverRows;

  const handlePageChange = (newPage: number) => {
    if (!isPageControlled) setPageState(newPage);
    onPageChange?.(newPage);
  };

  const handlePageSizeChange = (newSize: number) => {
    if (!isPageControlled) {
      setPageSizeState(newSize);
      setPageState(1); // reset to first page
    }
    onPageSizeChange?.(newSize);
  };

  const retry = () => setRetryCount((count) => count + 1);

  const handleSort = (key: string) => {
    const next = nextSort(sort, key);
    if (!isSortControlled) setSortState(next);
    // A new order makes the current page meaningless: start from the first one.
    // A controlled page is left to the parent, so it can change both in one update.
    if (!isPageControlled && page !== 1) {
      setPageState(1);
      onPageChange?.(1);
    }
    onSortChange?.(next);
  };

  const isLoading = externalLoading !== undefined ? externalLoading : loading;
  const summaryUnknown = !data && Boolean(fetchData) && (!hasServerResult || failure !== null);

  /** Props for one body row: the caller's own, plus clickability when onRowClick is set. */
  const rowProps = (row: T, rowIndex: number): React.HTMLAttributes<HTMLTableRowElement> => {
    const custom = getRowProps?.(row, rowIndex) ?? {};
    const extraClass = typeof rowClassName === "function" ? rowClassName(row, rowIndex) : rowClassName;
    const className = ["dt-tr", onRowClick && "dt-tr-clickable", extraClass, custom.className]
      .filter(Boolean)
      .join(" ");
    if (!onRowClick) return { ...custom, className };

    return {
      tabIndex: 0,
      ...custom,
      className,
      onClick: (event) => {
        custom.onClick?.(event);
        if (event.defaultPrevented) return;
        if (isInsideInteractive(event.target, event.currentTarget) || hasTextSelection()) return;
        onRowClick(row, rowIndex, event);
      },
      onKeyDown: (event) => {
        custom.onKeyDown?.(event);
        // Only keys pressed on the row itself: Enter in an input inside it is the input's.
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault(); // Space would otherwise scroll the page
          onRowClick(row, rowIndex, event);
        }
      },
    };
  };

  return (
    <div className={`dt-wrapper ${className ?? ""}`}>
      <table className={`dt-table ${tableClassName ?? ""}`}>
        <thead className="dt-thead">
          <tr>
            {columns.map((col) => {
              const direction = sort && sort.key === col.key ? sort.direction : null;
              return (
                <th
                  key={col.key}
                  className={classNames("dt-th", col.align && `dt-align-${col.align}`, col.className, col.headerClassName)}
                  style={col.width !== undefined ? { width: col.width } : undefined}
                  aria-sort={
                    col.sortable ? (direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none") : undefined
                  }
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      className={`dt-sort-button${direction ? " dt-sort-active" : ""}`}
                      onClick={() => handleSort(col.key)}
                    >
                      {col.header}
                      <SortIcon direction={direction} />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="dt-tbody">
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="dt-loading">
                <div className="dt-loading-wrapper">
                  <svg
                    className="dt-spinner"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span>Loading...</span>
                </div>
              </td>
            </tr>
          ) : !data && failure ? (
            <tr>
              <td colSpan={columns.length} className="dt-error">
                <div role="alert">
                  {renderError ? renderError(failure.error, retry) : (
                    <>
                      <span>Failed to load data.</span>{" "}
                      <button type="button" className="dt-retry" onClick={retry}>
                        Retry
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ) : displayData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="dt-empty">
                {renderEmpty ? renderEmpty() : (emptyMessage ?? "No data available")}
              </td>
            </tr>
          ) : (
            displayData.map((row, rowIndex) => (
              <tr key={getKeyForRow(row, rowIndex, rowKey, getRowKey)} {...rowProps(row, rowIndex)}>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={classNames(
                      "dt-td",
                      col.align && `dt-align-${col.align}`,
                      col.className,
                      typeof col.cellClassName === "function" ? col.cellClassName(row, rowIndex) : col.cellClassName
                    )}
                  >
                    {col.render
                      ? col.render(row, rowIndex)
                      : (row as any)?.[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        pageSizeOptions={pageSizeOptions}
        showPageSizeSelector={showPageSizeSelector}
        totalCount={totalCount}
        // Server-side, the total isn't known before the first page, or valid after an error
        showSummary={showSummary && !summaryUnknown}
        renderSummary={summaryUnknown ? undefined : renderSummary}
        className={paginationClassName}
      />
    </div>
  );
}
