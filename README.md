# dynamic-table-pkg

[![npm version](https://img.shields.io/npm/v/dynamic-table-pkg.svg)](https://www.npmjs.com/package/dynamic-table-pkg)
[![npm downloads](https://img.shields.io/npm/dm/dynamic-table-pkg.svg)](https://www.npmjs.com/package/dynamic-table-pkg)
[![CI](https://github.com/HassanAarish/dynamic-table-pkg/actions/workflows/ci.yml/badge.svg)](https://github.com/HassanAarish/dynamic-table-pkg/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://github.com/HassanAarish/dynamic-table-pkg/blob/main/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/HassanAarish/dynamic-table-pkg/blob/main/CONTRIBUTING.md)

A lightweight React table component with built-in pagination, loading and empty states, and ready-made styles built with Tailwind CSS. It's written in TypeScript.

**[▶ Try the live demo](https://stackblitz.com/github/HassanAarish/dynamic-table-pkg/tree/main/examples/demo?file=src%2FApp.tsx)**: runs in your browser, nothing to install.

[![Screenshot of dynamic-table-pkg showing a paginated user table with role badges, status indicators, page buttons and a rows-per-page selector](https://raw.githubusercontent.com/HassanAarish/dynamic-table-pkg/main/.github/assets/demo.png)](https://stackblitz.com/github/HassanAarish/dynamic-table-pkg/tree/main/examples/demo?file=src%2FApp.tsx)

## Contents

- [Live demo](#live-demo)
- [Features](#features)
- [Installation](#installation)
- [Setup](#setup)
- [Usage](#usage)
  - [Client-side pagination](#1-client-side-pagination)
  - [Server-side pagination](#2-server-side-pagination)
  - [Sorting](#3-sorting)
  - [Data that's already paged (URL-driven pages)](#4-data-thats-already-paged-url-driven-pages)
  - [Using Pagination on its own](#5-using-pagination-on-its-own)
- [API reference](#api-reference)
- [Styling and customization](#styling-and-customization)
- [Compatibility](#compatibility)
- [Contributing](#contributing)
- [Changelog and versioning](#changelog-and-versioning)
- [License](#license)

## Live demo

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/HassanAarish/dynamic-table-pkg/tree/main/examples/demo?file=src%2FApp.tsx)

The demo shows both ways of using the table:

- **Client-side pagination:** 48 users passed in with `data`, with sortable columns, a search filter and custom cell renderers (role badges and status dots).
- **Server-side pagination:** products loaded one page at a time with `fetchData` from a pretend API with a random delay, so you can see the loading state. Sorting a column asks the "server" for that order.

It opens in an online editor, so you can change the code and see the result straight away. The demo's source is in [`examples/demo`](https://github.com/HassanAarish/dynamic-table-pkg/tree/main/examples/demo). To run it on your own machine:

```bash
git clone https://github.com/HassanAarish/dynamic-table-pkg.git
cd dynamic-table-pkg/examples/demo
npm install
npm run dev
```

## Features

- **Client-side and server-side data:** pass all your data at once, or a fetch function that loads one page at a time.
- **Built-in pagination:** page buttons with ellipsis (`…`) for long ranges, and a rows-per-page selector.
- **Column sorting:** click a header to sort ascending, descending or back to the original order. Works client-side and server-side, and is accessible (`aria-sort`, keyboard).
- **Ready-made styles:** responsive default styles that don't change the rest of your app.
- **Custom cell renderers:** render any React content inside a cell.
- **TypeScript:** full type definitions are included.
- **ESM and CommonJS:** works with modern bundlers and with `require`.

## Installation

```bash
npm install dynamic-table-pkg
# or
yarn add dynamic-table-pkg
# or
pnpm add dynamic-table-pkg
```

`react` and `react-dom` (version 18 or 19) are peer dependencies, so your app must already have them installed.

## Setup

Import the stylesheet once, in your app's entry point (for example `main.tsx`, `App.tsx`, or `app/layout.tsx` in Next.js):

```tsx
import "dynamic-table-pkg/dist/dynamic-table-pkg.css";
```

The stylesheet only styles the table and pagination. It doesn't reset or change your app's global styles, and you don't need Tailwind CSS installed in your own project.

## Usage

### 1. Client-side pagination

If all your data is already loaded, pass the `data` array. The table splits it into pages for you.

**TypeScript (TSX)**

```tsx
import { DynamicTable, type Column } from "dynamic-table-pkg";
import "dynamic-table-pkg/dist/dynamic-table-pkg.css";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

const columns: Column<User>[] = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name" },
  { key: "email", header: "Email" },
  {
    key: "role",
    header: "Role",
    render: (row) => <strong>{row.role}</strong>,
  },
];

const data: User[] = [
  { id: 1, name: "John Doe", email: "john@example.com", role: "Admin" },
  { id: 2, name: "Jane Smith", email: "jane@example.com", role: "User" },
  // ... more data
];

export default function App() {
  return (
    <DynamicTable
      columns={columns}
      data={data}
      pageSize={5}
      pageSizeOptions={[5, 10, 20]}
    />
  );
}
```

**JavaScript (JSX)**

```jsx
import { DynamicTable } from "dynamic-table-pkg";
import "dynamic-table-pkg/dist/dynamic-table-pkg.css";

const columns = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name" },
  { key: "email", header: "Email" },
  { key: "role", header: "Role", render: (row) => <strong>{row.role}</strong> },
];

const data = [
  { id: 1, name: "John Doe", email: "john@example.com", role: "Admin" },
  { id: 2, name: "Jane Smith", email: "jane@example.com", role: "User" },
];

export default function App() {
  return <DynamicTable columns={columns} data={data} pageSize={5} />;
}
```

### 2. Server-side pagination

For large datasets, pass a `fetchData` function. The table calls it with the current page (starting from 1), the page size and the current [sort](#3-sorting), and shows a loading spinner while it waits.

`fetchData` must return `{ rows, totalCount }`, where `totalCount` is the total number of rows on the server, not just on this page.

> **Tip:** define `fetchData` outside your component, or wrap it in `useCallback`. A new `fetchData` means new results, so the table goes back to page 1 and fetches again. If you pass a new function on every render, that happens each time your component re-renders.

**TypeScript (TSX)**

```tsx
import { useCallback } from "react";
import { DynamicTable, type Column } from "dynamic-table-pkg";
import "dynamic-table-pkg/dist/dynamic-table-pkg.css";

interface Product {
  id: string;
  title: string;
  price: number;
}

const columns: Column<Product>[] = [
  { key: "id", header: "Product ID" },
  { key: "title", header: "Title" },
  { key: "price", header: "Price", render: (row) => `$${row.price.toFixed(2)}` },
];

export default function ProductsTable() {
  const fetchProducts = useCallback(async (page: number, pageSize: number) => {
    const response = await fetch(`/api/products?page=${page}&limit=${pageSize}`);
    const data = await response.json();
    return {
      rows: data.items as Product[], // rows for this page
      totalCount: data.total as number, // total rows on the server
    };
  }, []);

  return <DynamicTable columns={columns} fetchData={fetchProducts} pageSize={10} />;
}
```

**JavaScript (JSX)**

```jsx
import { DynamicTable } from "dynamic-table-pkg";
import "dynamic-table-pkg/dist/dynamic-table-pkg.css";

const columns = [
  { key: "id", header: "Product ID" },
  { key: "title", header: "Title" },
  { key: "price", header: "Price", render: (row) => `$${row.price.toFixed(2)}` },
];

// Defined outside the component, so it isn't re-created on every render
async function fetchProducts(page, pageSize) {
  const response = await fetch(`/api/products?page=${page}&limit=${pageSize}`);
  const data = await response.json();
  return { rows: data.items, totalCount: data.total };
}

export default function ProductsTable() {
  return <DynamicTable columns={columns} fetchData={fetchProducts} pageSize={10} />;
}
```

**Searching and filtering:** make a new `fetchData` when the filter changes, e.g. with `useCallback` and the search text as a dependency. The table then starts again from page 1, so a new search always shows its first page.

```tsx
const fetchUsers = useCallback(
  (page: number, pageSize: number) => api(`/users?page=${page}&pageSize=${pageSize}&search=${search}`),
  [search]
);

<DynamicTable columns={columns} fetchData={fetchUsers} />;
```

**Reloading after a change:** when your app changes the data itself, such as adding or deleting a row, change `reloadKey` to load the current page again. The page, page size and sort stay as they are.

```tsx
const [reloadKey, setReloadKey] = useState(0);

async function addProduct(product: NewProduct) {
  await api.createProduct(product);
  setReloadKey((key) => key + 1); // load this page again
}

<DynamicTable columns={columns} fetchData={fetchProducts} reloadKey={reloadKey} />;
```

### 3. Sorting

Add `sortable: true` to the columns people can sort by. Clicking a header sorts **ascending**, then **descending**, then back to the original order. Changing the sort goes back to page 1.

```tsx
const columns: Column<User>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "joined", header: "Joined", sortable: true, render: (row) => row.joined.toLocaleDateString() },
  // Custom order: by plan rank instead of alphabetically
  { key: "plan", header: "Plan", sortable: true, sortFn: (a, b) => PLAN_RANK[a.plan] - PLAN_RANK[b.plan] },
  { key: "email", header: "Email" }, // not sortable
];

<DynamicTable
  columns={columns}
  data={users}
  defaultSort={{ key: "name", direction: "asc" }}
  onSortChange={(sort) => console.log(sort)} // { key, direction } or null when unsorted
/>;
```

**Client-side (`data`):** all rows are sorted before they're split into pages. By default, values are compared by type: numbers numerically, text in natural order ("Item 2" before "Item 10", ignoring case), dates by time and booleans `false` first. Empty values (`null`, `undefined`, `""`) always come last. For anything else, pass a `sortFn`: an ascending comparison that the table reverses for descending.

**Server-side (`fetchData`):** the table doesn't reorder rows itself. It passes the sort to `fetchData` as a third argument, so your server can sort the whole dataset:

```ts
const fetchProducts = async (page: number, pageSize: number, sort: SortState | null) => {
  const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
  if (sort) params.set("sort", `${sort.direction === "desc" ? "-" : ""}${sort.key}`);
  const data = await (await fetch(`/api/products?${params}`)).json();
  return { rows: data.items, totalCount: data.total };
};
```

Existing two-argument `fetchData` functions keep working. They simply ignore the sort.

**Accessibility:** sortable headers are real `<button>`s, so they work with the keyboard, and the header cell gets `aria-sort="ascending" | "descending" | "none"` for screen readers.

### 4. Data that's already paged (URL-driven pages)

Sometimes your app already has just the current page's rows, for example a Next.js page that
reads `?page=3` from the URL and loads 25 rows from the database. Pass those rows as `data`,
with the total number of rows as `totalCount`, and the table shows them as given:

```tsx
<DynamicTable
  columns={columns}
  data={rows}        // only page 3's rows, already sorted
  totalCount={312}   // across all pages: 13 pages of 25
  page={3}
  pageSize={25}
  sort={{ key: "name", direction: "asc" }}
  onPageChange={(page) => goTo({ page })}
  onPageSizeChange={(size) => goTo({ size, page: 1 })}
  onSortChange={(sort) => goTo({ sort, page: 1 })}
/>
```

These props can also be used on their own:

- **`totalCount`** (with `data`): `data` is the current page only, so it isn't split into pages or sorted by the table. The page count comes from `totalCount`.
- **`page`**: the table shows this page, and makes `pageSize` controlled too. Clicking a page or changing the page size only calls `onPageChange` or `onPageSizeChange`. Nothing changes until you pass the new value.
- **`sort`**: the table shows this sort (`null` for unsorted). Clicking a header only calls `onSortChange`.

With a controlled `page`, the table doesn't go back to page 1 by itself when the sort or page size changes. Reset it in the same update, as above, so both changes land in one URL.

See [Next.js App Router](#nextjs-app-router) for a complete example with search params.

### 5. Using Pagination on its own

The `Pagination` component is exported too, so you can use it with your own lists or grids:

```tsx
import { useState } from "react";
import { Pagination } from "dynamic-table-pkg";

export function MyList({ items }: { items: string[] }) {
  const [page, setPage] = useState(1);
  const pageSize = 10;

  return (
    <>
      <ul>
        {items.slice((page - 1) * pageSize, page * pageSize).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <Pagination
        currentPage={page}
        totalPages={Math.ceil(items.length / pageSize)}
        onPageChange={setPage}
      />
    </>
  );
}
```

## API reference

### `<DynamicTable>` props (`DynamicTableProps<T>`)

| Prop                  | Type                                                       | Default           | Description                                                           |
| :-------------------- | :--------------------------------------------------------- | :---------------- | :-------------------------------------------------------------------- |
| `columns`             | `Column<T>[]`                                              | **Required**      | The table's columns                                                   |
| `data`                | `T[]`                                                      | -                 | All rows, for client-side pagination                                  |
| `fetchData`           | `(page, pageSize, sort) => Promise<{ rows: T[]; totalCount: number }>` | -     | Loads one page of rows, for server-side pagination. `sort` is `SortState` or `null`. A new function goes back to page 1 |
| `reloadKey`           | `unknown`                                                  | -                 | With `fetchData`: change it (e.g. increment a number) to load the current page again, keeping the page and sort. See [Server-side pagination](#2-server-side-pagination) |
| `initialPage`         | `number`                                                   | `1`               | The page shown first. Ignored when `page` is given                    |
| `page`                | `number`                                                   | -                 | Controlled page: changes only call `onPageChange`. Makes `pageSize` controlled too. See [already-paged data](#4-data-thats-already-paged-url-driven-pages) |
| `pageSize`            | `number`                                                   | `10`              | The initial number of rows per page, or the current one when `page` is given |
| `totalCount`          | `number`                                                   | -                 | With `data`: the total rows across all pages. `data` is then only the current page, shown as given |
| `pageSizeOptions`     | `number[]`                                                 | `[5, 10, 20, 50]` | Choices in the rows-per-page selector. An empty array hides the selector |
| `showPageSizeSelector` | `boolean`                                                 | `true`            | Set to `false` to hide the rows-per-page selector                     |
| `showSummary`         | `boolean`                                                  | `false`           | Shows "Showing 1–25 of 312" in the pagination bar. See [Pagination summary](#pagination-summary) |
| `renderSummary`       | `(summary: PaginationSummary) => React.ReactNode`          | -                 | Custom summary content, e.g. in another language. Shows the summary   |
| `loading`             | `boolean`                                                  | -                 | When set, controls the loading state instead of the built-in one      |
| `className`           | `string`                                                   | -                 | Extra classes for the outer wrapper                                   |
| `tableClassName`      | `string`                                                   | -                 | Extra classes for the `<table>` element                               |
| `paginationClassName` | `string`                                                   | -                 | Extra classes for the pagination bar                                  |
| `onPageChange`        | `(page: number) => void`                                   | -                 | Called when the page changes                                          |
| `onPageSizeChange`    | `(size: number) => void`                                   | -                 | Called when the rows-per-page value changes                           |
| `onError`             | `(error: unknown) => void`                                 | -                 | Called when the current server-side request fails                     |
| `renderError`         | `(error: unknown, retry: () => void) => React.ReactNode`   | -                 | Custom error content; `retry` repeats the failed page and page size   |
| `emptyMessage`        | `React.ReactNode`                                          | `"No data available"` | Shown when there are no rows                                      |
| `renderEmpty`         | `() => React.ReactNode`                                    | -                 | Custom content for the empty row, e.g. with a "Clear filters" button. Takes priority over `emptyMessage` |
| `defaultSort`         | `SortState`                                                | -                 | The sort to start with, e.g. `{ key: "name", direction: "asc" }`      |
| `sort`                | `SortState \| null`                                        | -                 | Controlled sort (`null` for unsorted): header clicks only call `onSortChange` |
| `onSortChange`        | `(sort: SortState \| null) => void`                        | -                 | Called when the sort changes; `null` means unsorted                   |
| `rowKey`              | `keyof T & string`                                         | `"id"`            | The field that identifies each row, e.g. `"_id"`. Used as the row's React key |
| `getRowKey`           | `(row: T, index: number) => React.Key`                     | -                 | Returns each row's React key. Takes priority over `rowKey`            |
| `onRowClick`          | `(row: T, index: number, event) => void`                   | -                 | Makes rows clickable, with the mouse or with Enter/Space. See [Clickable rows](#clickable-rows) |
| `rowClassName`        | `string \| ((row: T, index: number) => string \| undefined)` | -              | Extra classes for each row, e.g. to highlight the selected one        |
| `getRowProps`         | `(row: T, index: number) => React.HTMLAttributes<HTMLTableRowElement>` | -     | Any other attributes for each row, such as `data-*` or `aria-selected` |

Pass either `data` or `fetchData`, not both.

### Row keys

Each row needs a stable React key, so that a row keeps its state (a typed input, an open
menu) when sorting, paging or refetching moves it. By default the key is the row's `id`
field. If your rows are identified by another field, such as MongoDB's `_id`, name it
with `rowKey`, or compute the key with `getRowKey`:

```tsx
<DynamicTable columns={columns} data={users} rowKey="_id" />
<DynamicTable columns={columns} data={users} getRowKey={(user) => user.email} />
```

Key values that aren't strings or numbers, such as a MongoDB `ObjectId`, are converted to
their text. Rows without a key fall back to their position on the page, which doesn't keep
state when rows move.

### Pagination summary

Pass `showSummary` to show which rows are on the page, such as "Showing 1–25 of 312", in the
pagination bar. It works with `data`, `fetchData` and already-paged data (`totalCount`):

```tsx
<DynamicTable columns={columns} data={users} showSummary />
```

For other wording or languages, use `renderSummary`. It gets `{ from, to, total, page, pageSize }`:

```tsx
<DynamicTable
  columns={columns}
  data={users}
  renderSummary={({ from, to, total }) => `${from.toLocaleString()}–${to.toLocaleString()} von ${total.toLocaleString()}`}
/>
```

- On the last page, `to` stops at the total ("Showing 301–312 of 312"). With no rows, `from` and `to` are `0` ("Showing 0 of 0").
- With `fetchData`, the summary appears once the first page has loaded, and is hidden while an error is shown.
- It's announced to screen readers when it changes (`role="status"`), and styled with `.dt-pagination-summary`.
- Numbers aren't formatted by default, so server-rendered and browser text always match. Format them in `renderSummary` if you like.

### Empty state

When there are no rows, the table shows "No data available" in a full-width row. Change the
text with `emptyMessage`, or render anything with `renderEmpty`:

```tsx
<DynamicTable columns={columns} data={users} emptyMessage="No users match these filters." />

<DynamicTable
  columns={columns}
  data={users}
  renderEmpty={() => (
    <>
      No users match these filters.{" "}
      <button type="button" onClick={clearFilters}>Clear filters</button>
    </>
  )}
/>
```

While loading, or after a server-side error, the loading and error rows are shown instead.

### Clickable rows

Pass `onRowClick` to make each whole row clickable, for example to open a record:

```tsx
<DynamicTable
  columns={columns}
  data={orders}
  onRowClick={(order) => navigate(`/orders/${order.id}`)}
  rowClassName={(order) => (order.id === selectedId ? "bg-blue-50" : undefined)}
/>
```

- Rows can be reached with Tab, and Enter or Space opens them, like a click.
- Clicking a link, button, input or other control inside a row only does what that control does, without also clicking the row. Selecting text in a row to copy it doesn't click it either.
- Clickable rows get the `.dt-tr-clickable` class: a pointer cursor and a focus outline.

`rowClassName` and `getRowProps` work with or without `onRowClick`. A `className`, `onClick` or `onKeyDown` from `getRowProps` is combined with the table's own; call `event.preventDefault()` in its `onClick` to stop that row's `onRowClick`.

When `fetchData` throws or rejects, the table clears the previous rows and displays
an accessible "Failed to load data." message with a **Retry** button. Retry loads
the same page and page size again. Loading a page clears the error, and stale
requests never display errors or call `onError`. Errors are no longer written to
the console automatically; use `onError` to report them if needed.

```tsx
<DynamicTable
  columns={columns}
  fetchData={fetchData}
  onError={(error) => console.error("Could not load products", error)}
  renderError={(_error, retry) => (
    <button type="button" onClick={retry}>Try loading products again</button>
  )}
/>
```

### Development warnings

In development, the table warns in the console about props that would otherwise fail
silently, such as columns passed as strings or rows passed as React elements. Each warning
starts with `[dynamic-table-pkg]` and appears once per table:

```
[dynamic-table-pkg] Column 0 should be an object like { key: "name", header: "Name" }, but received "name".
```

It checks for:

- columns that aren't objects, or have no `key` or `header`
- duplicate column keys
- `data` entries that aren't objects (strings, React elements and so on)
- both `data` and `fetchData` passed, or neither
- a `defaultSort` or `sort` key that isn't a sortable column

Production builds never warn: the check uses `process.env.NODE_ENV`, which your bundler
(Vite, webpack, Next.js and others) sets to `"production"` in production builds.

### `Column<T>`

| Property   | Type                                         | Default      | Description                                                         |
| :--------- | :------------------------------------------- | :----------- | :------------------------------------------------------------------ |
| `key`      | `string`                                     | **Required** | Unique column key. By default, the cell shows `row[key]`           |
| `header`   | `string`                                     | **Required** | Text shown in the column header                                     |
| `render`   | `(row: T, index: number) => React.ReactNode` | -            | Custom cell content. `index` is the row's position on the current page |
| `sortable` | `boolean`                                    | -            | Lets users sort by this column by clicking its header               |
| `sortFn`   | `(a: T, b: T) => number`                     | -            | Custom ascending comparison for client-side sorting (reversed for descending) |
| `align`    | `"left" \| "center" \| "right"`              | `"left"`     | Alignment of the header and cells, e.g. `"right"` for numbers. Sort buttons follow it |
| `width`    | `string \| number`                           | -            | Column width, e.g. `120` (pixels) or `"20%"`                        |
| `className` | `string`                                    | -            | Extra classes for the header cell and every body cell               |
| `headerClassName` | `string`                              | -            | Extra classes for the header cell only                              |
| `cellClassName` | `string \| ((row: T, index: number) => string \| undefined)` | - | Extra classes for the body cells, or a function returning them per row |

Column classes are added after the built-in `dt-th` / `dt-td` classes, so they can override them:

```tsx
const columns: Column<Product>[] = [
  { key: "name", header: "Product", width: "40%" },
  { key: "price", header: "Price", align: "right", sortable: true, render: (p) => `$${p.price.toFixed(2)}` },
  { key: "stock", header: "Stock", align: "right", cellClassName: (p) => (p.stock === 0 ? "text-red-600" : undefined) },
  { key: "notes", header: "Notes", className: "whitespace-normal" }, // let long text wrap
];
```

`SortState` is `{ key: string; direction: "asc" | "desc" }`. `SortState`, `SortDirection` and `PaginationSummary` are exported as types.

### `<Pagination>` props (`PaginationProps`)

| Prop               | Type                     | Default      | Description                                                    |
| :----------------- | :----------------------- | :----------- | :------------------------------------------------------------- |
| `currentPage`      | `number`                 | **Required** | The active page, starting from 1                               |
| `totalPages`       | `number`                 | **Required** | Total number of pages. Nothing is shown when this is 1 or less |
| `onPageChange`     | `(page: number) => void` | **Required** | Called with the new page number                                |
| `pageSize`         | `number`                 | -            | Current value of the rows-per-page selector                    |
| `pageSizeOptions`  | `number[]`               | -            | Choices in the rows-per-page selector                          |
| `onPageSizeChange` | `(size: number) => void` | -            | Shows the rows-per-page selector when set together with `pageSizeOptions` |
| `showPageSizeSelector` | `boolean`            | `true`       | Set to `false` to hide the rows-per-page selector              |
| `totalCount`       | `number`                 | -            | Rows across all pages, for the summary                         |
| `showSummary`      | `boolean`                | `false`      | Shows "Showing 1–25 of 312". Needs `pageSize` and `totalCount` |
| `renderSummary`    | `(summary: PaginationSummary) => React.ReactNode` | - | Custom summary content. Shows the summary              |
| `siblingCount`     | `number`                 | `1`          | Number of page buttons shown on each side of the current page  |
| `className`        | `string`                 | -            | Extra classes for the pagination bar                           |

## Styling and customization

There are two ways to change how the table looks.

**1. Pass your own classes** with the `className`, `tableClassName` and `paginationClassName` props.

**2. Override the built-in classes** in your own CSS. The package's styles are in CSS cascade layers, so any normal (un-layered) CSS you write wins over them without needing `!important`.

| Class                      | Element                          |
| :------------------------- | :------------------------------- |
| `.dt-wrapper`              | Outer wrapper                    |
| `.dt-table`                | `<table>`                        |
| `.dt-thead`, `.dt-th`      | Header row and header cells      |
| `.dt-tbody`                | `<tbody>`                        |
| `.dt-tr`, `.dt-td`         | Body rows and cells              |
| `.dt-tr-clickable`         | Body rows when `onRowClick` is set |
| `.dt-loading`, `.dt-spinner` | Loading state                  |
| `.dt-empty`                | Empty state cell                 |
| `.dt-error`                | Server-side error cell           |
| `.dt-retry`                | Default error retry button       |
| `.dt-sort-button`          | Clickable header of a sortable column |
| `.dt-sort-active`          | Added to the header button of the sorted column |
| `.dt-sort-icon`            | Sort direction arrow             |
| `.dt-align-left`, `.dt-align-center`, `.dt-align-right` | Header and body cells of columns with `align` |
| `.dt-pagination-container` | Pagination bar (`<nav>`)         |
| `.dt-pagination-summary`   | "Showing 1–25 of 312" text       |

```css
/* Example: a darker header and roomier cells */
.dt-thead { background: #111827; }
.dt-th    { color: #f9fafb; }
.dt-td    { padding: 1.25rem 1.5rem; }
```

The theme colours are CSS variables you can override too:

```css
:root {
  --color-primary: #7c3aed;        /* active page button */
  --color-primary-hover: #6d28d9;
  --color-table-border: #e5e7eb;
  --color-table-header: #f9fafb;
  --color-table-row-hover: #f3f4f6;
}
```

## Compatibility

| Requirement | Supported                                         |
| :---------- | :------------------------------------------------ |
| React       | 18 and 19                                         |
| Module formats | ESM (`import`) and CommonJS (`require`)        |
| TypeScript  | Type definitions included                         |
| Browsers    | Modern evergreen browsers (Chrome, Edge, Firefox, Safari) |
| Next.js     | Pages Router and App Router (the components are marked `"use client"`) |

### Next.js App Router

The package is marked `"use client"`, so you can import `DynamicTable` straight into a server component and pass it plain data:

```tsx
// app/users/page.tsx (a server component)
import { DynamicTable } from "dynamic-table-pkg";

export default async function UsersPage() {
  const users = await getUsers();
  return <DynamicTable columns={[{ key: "name", header: "Name", sortable: true }]} data={users} />;
}
```

Server components can't pass **functions** to client components, though. If you use `render`, `sortFn`, `fetchData`, `onPageChange` or `onSortChange`, put the table in your own client component and pass the data to it:

```tsx
// app/users/UsersTable.tsx
"use client";
import { DynamicTable, type Column } from "dynamic-table-pkg";

const columns: Column<User>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "email", header: "Email", render: (u) => <a href={`mailto:${u.email}`}>{u.email}</a> },
];

export function UsersTable({ users }: { users: User[] }) {
  return <DynamicTable columns={columns} data={users} />;
}
```

#### Paging and sorting through the URL

For large tables, let the server component load one page, based on the URL's search params,
and have the table change the URL. Pages can then be bookmarked and shared, and the back
button works:

```tsx
// app/users/page.tsx (a server component)
import { UsersTable } from "./UsersTable";

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const page = Number(params.page ?? 1);
  const size = Number(params.size ?? 25);
  const sort = params.sort ? { key: params.sort, direction: params.dir === "desc" ? "desc" : "asc" } as const : null;

  const { rows, totalCount } = await getUsers({ page, size, sort }); // your database query
  return <UsersTable rows={rows} totalCount={totalCount} page={page} pageSize={size} sort={sort} />;
}
```

```tsx
// app/users/UsersTable.tsx
"use client";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DynamicTable, type Column, type SortState } from "dynamic-table-pkg";

const columns: Column<User>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "email", header: "Email" },
];

type Props = { rows: User[]; totalCount: number; page: number; pageSize: number; sort: SortState | null };

export function UsersTable({ rows, totalCount, page, pageSize, sort }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Change some search params in one navigation
  const goTo = (changes: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value === undefined) params.delete(name);
      else params.set(name, String(value));
    }
    startTransition(() => router.push(`${pathname}?${params}`));
  };

  return (
    <DynamicTable
      columns={columns}
      data={rows}
      totalCount={totalCount}
      page={page}
      pageSize={pageSize}
      pageSizeOptions={[10, 25, 50]}
      sort={sort}
      loading={isPending}
      onPageChange={(next) => goTo({ page: next })}
      onPageSizeChange={(size) => goTo({ size, page: 1 })}
      onSortChange={(next) => goTo({ sort: next?.key, dir: next?.direction, page: 1 })}
    />
  );
}
```

`loading={isPending}` shows the loading row while the next page loads on the server.

## Contributing

Contributions are welcome: bug reports, feature ideas, documentation and code.

- 🐛 **Found a bug?** [Open a bug report](https://github.com/HassanAarish/dynamic-table-pkg/issues/new?template=bug_report.yml)
- 💡 **Have an idea?** [Request a feature](https://github.com/HassanAarish/dynamic-table-pkg/issues/new?template=feature_request.yml)
- 🔧 **Want to send code?** Read the [contributing guide](https://github.com/HassanAarish/dynamic-table-pkg/blob/main/CONTRIBUTING.md) for setup, coding guidelines and the pull request process.
- 🔒 **Security problem?** Please report it privately. See [SECURITY.md](https://github.com/HassanAarish/dynamic-table-pkg/blob/main/SECURITY.md).

Everyone taking part is expected to follow the [Code of Conduct](https://github.com/HassanAarish/dynamic-table-pkg/blob/main/CODE_OF_CONDUCT.md).

## Changelog and versioning

Every release is listed in [CHANGELOG.md](https://github.com/HassanAarish/dynamic-table-pkg/blob/main/CHANGELOG.md).

This package follows [Semantic Versioning](https://semver.org/):

- **Patch** releases (`0.1.x`) fix bugs.
- **Minor** releases (`0.x.0`) add features.
- **Major** releases (`x.0.0`) contain breaking changes.

While the version is below `1.0.0`, a minor release may include breaking changes. They are always called out in the changelog.

## License

[MIT](https://github.com/HassanAarish/dynamic-table-pkg/blob/main/LICENSE) © Aarish Jafri

---

## Support the project

If this package saves you time:

- ⭐ [Star the repository](https://github.com/HassanAarish/dynamic-table-pkg) on GitHub
- 📢 Tell your colleagues and friends about it

## About the author

I build and publish React components and utility packages. Follow along for more:

- 🌐 **Portfolio:** [Aarish Jafri](https://aarishjafri-dev.vercel.app/)
- 👤 **GitHub:** [@HassanAarish](https://github.com/HassanAarish)
- 💼 **LinkedIn:** [Aarish Jafri](https://www.linkedin.com/in/aarish-jafri-developer/)

**Need a custom package?** I'm available for custom React component development, npm package creation, feature additions to existing packages, and technical consulting. Get in touch on [LinkedIn](https://www.linkedin.com/in/aarish-jafri-developer/).

Made with ❤️ by [Aarish Jafri](https://github.com/HassanAarish)
