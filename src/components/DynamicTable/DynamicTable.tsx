import { useState, useEffect, useRef, useMemo } from "react";
import type { DynamicTableProps, SortState } from "../../types";
import { Pagination } from "../Pagination/Pagination";
import { nextSort, sortRows } from "../../utils/sort";
import { getKeyForRow } from "../../utils/rowKey";
import { hasTextSelection, isInsideInteractive } from "../../utils/rowClick";

/** Arrow showing a column's sort direction (both arrows, dimmed, when not sorted by it). */
function SortIcon({ direction }: { direction: "asc" | "desc" | null }) {
  return (
    <svg className="dt-sort-icon" data-direction={direction ?? "none"} viewBox="0 0 10 14" aria-hidden="true">
      <path d="M5 1 L9 5.5 H1 Z" opacity={direction === "desc" ? 0.25 : 1} />
      <path d="M5 13 L1 8.5 H9 Z" opacity={direction === "asc" ? 0.25 : 1} />
    </svg>
  );
}

export function DynamicTable<T>({
  columns,
  data,
  fetchData,
  initialPage = 1,
  pageSize: defaultPageSize = 10,
  pageSizeOptions = [5, 10, 20, 50],
  loading: externalLoading,
  className,
  tableClassName,
  paginationClassName,
  onPageChange,
  onPageSizeChange,
  onError,
  renderError,
  defaultSort,
  onSortChange,
  rowKey,
  getRowKey,
  onRowClick,
  rowClassName,
  getRowProps,
  emptyMessage,
  renderEmpty,
}: DynamicTableProps<T>) {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  // Rows and total count loaded by `fetchData` (server-side mode only)
  const [serverRows, setServerRows] = useState<T[]>([]);
  const [serverTotalCount, setServerTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  // Keep failure presence separate from its value: promises can reject with null.
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [sort, setSort] = useState<SortState | null>(defaultSort ?? null);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const totalCount = data ? data.length : serverTotalCount;
  const totalPages = Math.ceil(totalCount / pageSize);

  // If the data shrinks (e.g. after filtering) and the current page no longer
  // exists, show the last page that does instead of an empty table.
  const currentPage = totalPages > 0 ? Math.min(page, totalPages) : page;

  useEffect(() => {
    if (currentPage !== page) {
      setPage(currentPage);
      onPageChange?.(currentPage);
    }
  }, [currentPage, page]);

  // Server-side fetching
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
  }, [fetchData, page, pageSize, sort, retryCount]);

  // Client-side: sort all rows first, then take the current page.
  const sortedData = useMemo(() => (data ? sortRows(data, columns, sort) : undefined), [data, columns, sort]);

  const displayData = sortedData
    ? sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : serverRows;

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    onPageChange?.(newPage);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1); // reset to first page
    onPageSizeChange?.(newSize);
  };

  const retry = () => setRetryCount((count) => count + 1);

  const handleSort = (key: string) => {
    const next = nextSort(sort, key);
    setSort(next);
    // A new order makes the current page meaningless: start from the first one.
    if (page !== 1) {
      setPage(1);
      onPageChange?.(1);
    }
    onSortChange?.(next);
  };

  const isLoading = externalLoading !== undefined ? externalLoading : loading;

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
              const direction = sort?.key === col.key ? sort.direction : null;
              return (
                <th
                  key={col.key}
                  className="dt-th"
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
                  <td key={col.key} className="dt-td">
                    {col.render
                      ? col.render(row, rowIndex)
                      : (row as any)[col.key]}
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
        className={paginationClassName}
      />
    </div>
  );
}
