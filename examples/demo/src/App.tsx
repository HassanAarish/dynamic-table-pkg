import { useCallback, useEffect, useMemo, useState } from "react";
import { DynamicTable, type Column, type SortState } from "dynamic-table-pkg";
import { users, type User, type Product } from "./data";
import { fetchProducts } from "./fakeApi";

const REPO = "https://github.com/HassanAarish/dynamic-table-pkg";

/* ---------- 1. Client-side: all rows are in memory ---------- */

const userColumns: Column<User>[] = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name", sortable: true },
  { key: "email", header: "Email", sortable: true },
  {
    key: "role",
    header: "Role",
    sortable: true,
    render: (row) => <span className={`badge badge-${row.role.toLowerCase()}`}>{row.role}</span>,
  },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <span className="status">
        <span className={`dot dot-${row.status.toLowerCase()}`} />
        {row.status}
      </span>
    ),
  },
];

function ClientSideDemo() {
  const [search, setSearch] = useState("");
  const [lastEvent, setLastEvent] = useState("—");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? users.filter((u) => `${u.name} ${u.email} ${u.role} ${u.status}`.toLowerCase().includes(q))
      : users;
  }, [search]);

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2>Client-side pagination</h2>
          <p>
            All {users.length} rows are passed in with <code>data</code>; the table splits them
            into pages. Click a column header to sort all of them. Go to a later page, then type in the
            search box: the table moves back to the last page that still exists.
          </p>
        </div>
        <input
          className="search"
          type="search"
          placeholder="Filter users…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Filter users"
        />
      </header>

      <DynamicTable
        columns={userColumns}
        data={filtered}
        pageSize={5}
        pageSizeOptions={[5, 10, 25, 50]}
        onPageChange={(page) => setLastEvent(`onPageChange(${page})`)}
        onPageSizeChange={(size) => setLastEvent(`onPageSizeChange(${size})`)}
        onSortChange={(sort) => setLastEvent(sort ? `onSortChange(${sort.key}, ${sort.direction})` : "onSortChange(null)")}
      />

      <p className="event">
        {filtered.length} of {users.length} users · last callback: <code>{lastEvent}</code>
      </p>
    </section>
  );
}

/* ---------- 2. Server-side: one page is fetched at a time ---------- */

const productColumns: Column<Product>[] = [
  { key: "id", header: "SKU" },
  { key: "title", header: "Product", sortable: true },
  { key: "category", header: "Category", sortable: true },
  {
    key: "price",
    header: "Price",
    sortable: true,
    render: (row) => `$${row.price.toFixed(2)}`,
  },
  {
    key: "stock",
    header: "Stock",
    sortable: true,
    render: (row) =>
      row.stock === 0 ? <span className="badge badge-out">Out of stock</span> : row.stock,
  },
];

function ServerSideDemo() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [requests, setRequests] = useState(0);

  // Wait until the user stops typing before asking the "server"
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(id);
  }, [search]);

  // useCallback: only create a new fetch function when the search changes,
  // so the table doesn't refetch on every re-render
  const fetchData = useCallback(
    (page: number, pageSize: number, sort: SortState | null) => {
      setRequests((n) => n + 1);
      return fetchProducts(page, pageSize, debouncedSearch, sort);
    },
    [debouncedSearch]
  );

  return (
    <section className="card">
      <header className="card-header">
        <div>
          <h2>Server-side pagination</h2>
          <p>
            <code>fetchData</code> loads one page at a time from a pretend API with a random
            300–1200&nbsp;ms delay, and the pretend server sorts when you click a header. Click through
            pages quickly: slow, out-of-date responses are ignored, so the rows always match the selected page.
          </p>
        </div>
        <input
          className="search"
          type="search"
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search products"
        />
      </header>

      {/* `key` remounts the table on a new search, so it starts again from page 1 */}
      <DynamicTable
        key={debouncedSearch}
        columns={productColumns}
        fetchData={fetchData}
        pageSize={10}
        pageSizeOptions={[10, 20, 50]}
      />

      <p className="event">
        Requests sent to the pretend API: <code>{requests}</code>
      </p>
    </section>
  );
}

/* ---------- Page ---------- */

export function App() {
  return (
    <main className="page">
      <header className="hero">
        <h1>dynamic-table-pkg</h1>
        <p>A lightweight React table with built-in pagination. Try it below.</p>
        <pre className="install">
          <code>npm install dynamic-table-pkg</code>
        </pre>
        <nav className="links">
          <a href={REPO}>GitHub</a>
          <a href="https://www.npmjs.com/package/dynamic-table-pkg">npm</a>
          <a href={`${REPO}#readme`}>Documentation</a>
        </nav>
      </header>

      <ClientSideDemo />
      <ServerSideDemo />

      <footer className="footer">
        This demo's code is in{" "}
        <a href={`${REPO}/tree/main/examples/demo`}>examples/demo</a>. Edit{" "}
        <code>src/App.tsx</code> to experiment.
      </footer>
    </main>
  );
}
