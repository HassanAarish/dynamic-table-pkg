export interface Column<T = any> {
  key: string;
  header: string;
  render?: (row: T, index: number) => React.ReactNode;
  sortable?: boolean;
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  siblingCount?: number; // for ellipsis logic
  className?: string;
}

export interface DynamicTableProps<T = any> {
  columns: Column<T>[];
  // Client‑side: pass all data
  data?: T[];
  // Server‑side: pass a fetch function
  fetchData?: (
    page: number,
    pageSize: number
  ) => Promise<{ rows: T[]; totalCount: number }>;
  // Pagination options
  initialPage?: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  // Visual
  loading?: boolean; // external loading state for server‑side
  className?: string;
  tableClassName?: string;
  paginationClassName?: string;
  // Server-side error handling
  onError?: (error: unknown) => void;
  renderError?: (error: unknown, retry: () => void) => React.ReactNode;
  // Callbacks
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}
