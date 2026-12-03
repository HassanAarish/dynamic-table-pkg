import type { SortState } from "dynamic-table-pkg";
import { products, type Product } from "./data";

/**
 * Pretend server endpoint, e.g. GET /api/products?page=2&limit=10&q=lamp
 *
 * In a real app this would be a `fetch` call. The random delay (300–1200 ms)
 * shows the loading state, and means responses can arrive out of order when
 * you click quickly: the table only ever shows the page you're on.
 */
export async function fetchProducts(
  page: number,
  pageSize: number,
  search = "",
  sort: SortState | null = null
): Promise<{ rows: Product[]; totalCount: number }> {
  await new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 900));

  const q = search.trim().toLowerCase();
  const matching = q
    ? products.filter((p) => `${p.title} ${p.category} ${p.id}`.toLowerCase().includes(q))
    : products;

  // A real API would sort in the database, e.g. ORDER BY / .sort({ price: -1 })
  const sorted = sort
    ? [...matching].sort((a, b) => {
        const x = a[sort.key as keyof Product];
        const y = b[sort.key as keyof Product];
        const order = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
        return sort.direction === "asc" ? order : -order;
      })
    : matching;

  const start = (page - 1) * pageSize;
  return {
    rows: sorted.slice(start, start + pageSize),
    totalCount: matching.length,
  };
}
