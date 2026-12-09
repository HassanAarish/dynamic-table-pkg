import React, { useId } from "react";
import type { PaginationProps } from "../../types";
import { formatSummary, getSummary } from "../../utils/summary";

const DOTS = "...";
function generatePages(
  current: number,
  total: number,
  siblingCount = 1
): (number | string)[] {
  const totalNumbers = siblingCount * 2 + 5;
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const leftSiblingIndex = Math.max(current - siblingCount, 2);
  const rightSiblingIndex = Math.min(current + siblingCount, total - 1);

  const showLeftDots = leftSiblingIndex > 2;
  const showRightDots = rightSiblingIndex < total - 1;

  const pages: (number | string)[] = [1];

  if (showLeftDots) pages.push(DOTS);
  for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) {
    pages.push(i);
  }
  if (showRightDots) pages.push(DOTS);
  pages.push(total);

  return pages;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions,
  showPageSizeSelector = true,
  totalCount,
  showSummary = false,
  renderSummary,
  siblingCount = 1,
  className,
}) => {
  // Unique per instance, so several tables on one page don't share an id
  const pageSizeSelectId = useId();

  const showPageButtons = totalPages > 1;
  const hasPageSizeSelector = Boolean(showPageSizeSelector && onPageSizeChange && pageSizeOptions?.length);

  const summary =
    (showSummary || renderSummary) && pageSize !== undefined && totalCount !== undefined
      ? getSummary(currentPage, pageSize, totalCount)
      : null;

  // Keep the bar while the page-size selector is available, even on a single
  // page; otherwise users who pick a large page size can't switch back.
  if (!showPageButtons && !hasPageSizeSelector && !summary) return null;

  const pages = showPageButtons
    ? generatePages(currentPage, totalPages, siblingCount)
    : [];

  // Base button classes
  const baseButtonClass =
    "relative inline-flex items-center px-4 py-2 text-sm font-semibold focus:z-20 focus:outline-offset-0 transition-colors duration-150";

  // Navigation button classes (prev/next)
  const navButtonClass =
    "relative inline-flex items-center px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150";

  return (
    <nav
      className={`dt-pagination-container flex items-center justify-between px-4 py-3 sm:px-6 ${className ?? ""}`}
      aria-label="Table pagination"
    >
      {summary && (
        <p className="dt-pagination-summary" role="status" aria-live="polite">
          {renderSummary ? renderSummary(summary) : formatSummary(summary)}
        </p>
      )}

      {showPageButtons && (
      <ul className="flex items-center gap-1 -space-x-px">
        {/* Previous Button */}
        <li>
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`${navButtonClass} rounded-l-md`}
            aria-label="Previous page"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </li>

        {/* Page Numbers */}
        {pages.map((page, idx) => (
          <li key={idx}>
            {page === DOTS ? (
              <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-inset ring-gray-300 focus:outline-offset-0">
                {DOTS}
              </span>
            ) : (
              <button
                onClick={() => onPageChange(page as number)}
                className={`${baseButtonClass} ${
                  page === currentPage
                    ? "z-10 bg-primary text-white ring-1 ring-primary hover:bg-primary-hover"
                    : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
                }`}
                aria-current={page === currentPage ? "page" : undefined}
                aria-label={`Page ${page}`}
              >
                {page}
              </button>
            )}
          </li>
        ))}

        {/* Next Button */}
        <li>
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`${navButtonClass} rounded-r-md`}
            aria-label="Next page"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </li>
      </ul>
      )}

      {/* Page Size Selector */}
      {hasPageSizeSelector && onPageSizeChange && pageSizeOptions && (
        <div className="ml-auto flex items-center gap-2">
          <label htmlFor={pageSizeSelectId} className="text-sm text-gray-700">
            Rows per page:
          </label>
          <select
            id={pageSizeSelectId}
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="block rounded-md border-0 py-1.5 pl-3 pr-10 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-primary sm:text-sm sm:leading-6 transition-shadow duration-150"
          >
            {pageSizeOptions.map((size, index) => (
              <option key={size || index} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      )}
    </nav>
  );
};
