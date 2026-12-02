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
  - [Using Pagination on its own](#3-using-pagination-on-its-own)
- [API reference](#api-reference)
- [Styling and customization](#styling-and-customization)
- [Compatibility](#compatibility)
- [Contributing](#contributing)
- [Changelog and versioning](#changelog-and-versioning)
- [License](#license)

## Live demo

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/HassanAarish/dynamic-table-pkg/tree/main/examples/demo?file=src%2FApp.tsx)

The demo shows both ways of using the table:

- **Client-side pagination:** 48 users passed in with `data`, with a search filter and custom cell renderers (role badges and status dots).
- **Server-side pagination:** products loaded one page at a time with `fetchData` from a pretend API with a random delay, so you can see the loading state.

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

For large datasets, pass a `fetchData` function. The table calls it with the current page (starting from 1) and page size, and shows a loading spinner while it waits.

`fetchData` must return `{ rows, totalCount }`, where `totalCount` is the total number of rows on the server, not just on this page.

> **Tip:** define `fetchData` outside your component, or wrap it in `useCallback`. If you pass a new function on every render, the table fetches again each time your component re-renders.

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

### 3. Using Pagination on its own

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
| `fetchData`           | `(page, pageSize) => Promise<{ rows: T[]; totalCount: number }>` | -           | Loads one page of rows, for server-side pagination                    |
| `initialPage`         | `number`                                                   | `1`               | The page shown first                                                  |
| `pageSize`            | `number`                                                   | `10`              | The initial number of rows per page                                   |
| `pageSizeOptions`     | `number[]`                                                 | `[5, 10, 20, 50]` | Choices in the rows-per-page selector                                 |
| `loading`             | `boolean`                                                  | -                 | When set, controls the loading state instead of the built-in one      |
| `className`           | `string`                                                   | -                 | Extra classes for the outer wrapper                                   |
| `tableClassName`      | `string`                                                   | -                 | Extra classes for the `<table>` element                               |
| `paginationClassName` | `string`                                                   | -                 | Extra classes for the pagination bar                                  |
| `onPageChange`        | `(page: number) => void`                                   | -                 | Called when the page changes                                          |
| `onPageSizeChange`    | `(size: number) => void`                                   | -                 | Called when the rows-per-page value changes                           |
| `onError`             | `(error: unknown) => void`                                 | -                 | Called when the current server-side request fails                     |
| `renderError`         | `(error: unknown, retry: () => void) => React.ReactNode`   | -                 | Custom error content; `retry` repeats the failed page and page size   |

Pass either `data` or `fetchData`, not both. If a row has an `id` field, it's used as the React key for that row.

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

### `Column<T>`

| Property   | Type                                         | Default      | Description                                                         |
| :--------- | :------------------------------------------- | :----------- | :------------------------------------------------------------------ |
| `key`      | `string`                                     | **Required** | Unique column key. By default, the cell shows `row[key]`           |
| `header`   | `string`                                     | **Required** | Text shown in the column header                                     |
| `render`   | `(row: T, index: number) => React.ReactNode` | -            | Custom cell content. `index` is the row's position on the current page |
| `sortable` | `boolean`                                    | -            | Reserved for future sorting support. It currently has no effect     |

### `<Pagination>` props (`PaginationProps`)

| Prop               | Type                     | Default      | Description                                                    |
| :----------------- | :----------------------- | :----------- | :------------------------------------------------------------- |
| `currentPage`      | `number`                 | **Required** | The active page, starting from 1                               |
| `totalPages`       | `number`                 | **Required** | Total number of pages. Nothing is shown when this is 1 or less |
| `onPageChange`     | `(page: number) => void` | **Required** | Called with the new page number                                |
| `pageSize`         | `number`                 | -            | Current value of the rows-per-page selector                    |
| `pageSizeOptions`  | `number[]`               | -            | Choices in the rows-per-page selector                          |
| `onPageSizeChange` | `(size: number) => void` | -            | Shows the rows-per-page selector when set together with `pageSizeOptions` |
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
| `.dt-loading`, `.dt-spinner` | Loading state                  |
| `.dt-empty`                | "No data available" state        |
| `.dt-error`                | Server-side error cell           |
| `.dt-retry`                | Default error retry button       |
| `.dt-pagination-container` | Pagination bar (`<nav>`)         |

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

- 🌐 **Portfolio:** [Aarish Jafri](https://portfolio-iota-swart-uusi40h021.vercel.app/)
- 👤 **GitHub:** [@HassanAarish](https://github.com/HassanAarish)
- 💼 **LinkedIn:** [Aarish Jafri](https://www.linkedin.com/in/aarish-jafri-developer/)

**Need a custom package?** I'm available for custom React component development, npm package creation, feature additions to existing packages, and technical consulting. Get in touch on [LinkedIn](https://www.linkedin.com/in/aarish-jafri-developer/).

Made with ❤️ by [Aarish Jafri](https://github.com/HassanAarish)
