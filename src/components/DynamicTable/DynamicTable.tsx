import React, { useState, useEffect, useCallback } from "react";
import { DynamicTableProps, Column } from "@/src/types";
import { Pagination } from "../Pagination/Pagination";

export function DynamicTable<T extends { id?: string | number }>({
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
}: DynamicTableProps<T>) {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [internalData, setInternalData] = useState<T[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const totalPages = Math.ceil(totalCount / pageSize);

  // Client‑side slicing if `data` is provided
  useEffect(() => {
    if (data) {
      setInternalData(data);
      setTotalCount(data?.length);
    }
  }, [data]);

  // Server‑side fetching
  const fetchPageData = useCallback(async () => {
    if (!fetchData) return;
    setLoading(true);
    try {
      const result = await fetchData(page, pageSize);
      setInternalData(result?.rows || []);
      setTotalCount(result?.totalCount || 0);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  }, [fetchData, page, pageSize]);

  useEffect(() => {
    if (fetchData) {
      fetchPageData();
    }
  }, [fetchPageData]);

  // Determine which rows to display in client‑side mode
  const displayData = data
    ? internalData?.slice((page - 1) * pageSize, page * pageSize)
    : internalData;

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    onPageChange?.(newPage);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1); // reset to first page
    onPageSizeChange?.(newSize);
  };

  const isLoading = externalLoading !== undefined ? externalLoading : loading;

  return (
    <div className={`dt-wrapper ${className ?? ""}`}>
      <table className={`dt-table ${tableClassName ?? ""}`}>
        <thead className="dt-thead">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="dt-th">
                {col.header}
              </th>
            ))}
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
          ) : displayData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="dt-empty">
                No data available
              </td>
            </tr>
          ) : (
            displayData.map((row, rowIndex) => (
              <tr key={row.id ?? rowIndex} className="dt-tr">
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
        currentPage={page}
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
