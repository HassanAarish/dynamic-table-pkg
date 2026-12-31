# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.2] - 2026-12-31

### Added

- `reloadKey` prop: with `fetchData`, change it (for example increment a number) to load the current page again, keeping the page, page size and sort ([#44](https://github.com/HassanAarish/dynamic-table-pkg/issues/44)). Use it after the app changes the data itself, such as adding or deleting a row, instead of making a new `fetchData` with a dummy dependency.

### Fixed

- A new `fetchData`, such as one made for a new search, now goes back to page 1 and calls `onPageChange(1)`, as a sort change does ([#43](https://github.com/HassanAarish/dynamic-table-pkg/issues/43)). Before, the table stayed on the current page: a search from page 3 first asked for page 3 of the new results, flashed "No data available" when there were fewer pages, then landed on the last page instead of the first. The old page is no longer requested from the new function. A controlled `page` is left as it is.

## [0.4.1] - 2026-12-11

### Fixed

- `Pagination` now shows the same number of page buttons on every page, and `…` never hides a single page ([#31](https://github.com/HassanAarish/dynamic-table-pkg/issues/31)). On page 1 of 13 it shows `1 2 3 4 5 … 13` instead of `1 2 … 13`, so nearby pages are one click away, and the buttons no longer shift as you move. Props, classes and markup are unchanged.

## [0.4.0] - 2026-12-09

### Added

- `rowKey` and `getRowKey` props choose each row's React key, for rows identified by something other than `id`, such as MongoDB's `_id` ([#12](https://github.com/HassanAarish/dynamic-table-pkg/issues/12)). Rows then keep their state, such as a typed input or an open menu, when sorting, paging or refetching moves them. Key values such as a MongoDB `ObjectId` are converted to text. Without either prop, the key is still `row.id`, then the row's position.
- Clickable rows with `onRowClick(row, index, event)` ([#13](https://github.com/HassanAarish/dynamic-table-pkg/issues/13)). Rows can be reached with Tab and opened with Enter or Space. Clicks on links, buttons, inputs and other controls inside a row, and selecting text, don't trigger it. Clickable rows get the new `.dt-tr-clickable` class, with a pointer cursor and a focus outline.
- `rowClassName` (a string, or a function of the row) and `getRowProps` (any other row attributes, such as `data-*` or `aria-selected`) ([#13](https://github.com/HassanAarish/dynamic-table-pkg/issues/13)).
- A customisable empty state ([#14](https://github.com/HassanAarish/dynamic-table-pkg/issues/14)): `emptyMessage` replaces the "No data available" text, and `renderEmpty` renders any content, such as a "Clear filters" button, in the same full-width row.
- Data that's already paged, such as URL-driven pages in the Next.js App Router ([#15](https://github.com/HassanAarish/dynamic-table-pkg/issues/15)):
  - `totalCount` with `data`: `data` is just the current page, shown as given (not split into pages or sorted), and the page count comes from `totalCount`.
  - `page` makes the page and page size controlled: changes only call `onPageChange` / `onPageSizeChange`.
  - `sort` makes the sort controlled: header clicks only call `onSortChange`.
  - The README has a complete App Router example using search params.
- `showPageSizeSelector` on `DynamicTable` and `Pagination`: set it to `false` to hide the rows-per-page selector ([#16](https://github.com/HassanAarish/dynamic-table-pkg/issues/16)). An empty `pageSizeOptions` still hides it too, and is now documented.
- Per-column styling ([#17](https://github.com/HassanAarish/dynamic-table-pkg/issues/17)): `align` (`"left"`, `"center"` or `"right"`, including the sort button), `width`, `className` (header and cells), `headerClassName` and `cellClassName` (a string, or a function of the row). The classes come after the built-in ones, so they can override them. New styling classes: `.dt-align-left`, `.dt-align-center` and `.dt-align-right`.
- A pagination summary, "Showing 1–25 of 312" ([#18](https://github.com/HassanAarish/dynamic-table-pkg/issues/18)). `showSummary` (default `false`) and `renderSummary` for custom wording, on `DynamicTable` and `Pagination` (which also gets `totalCount`). It's correct in client-side, server-side and controlled modes, stops at the total on the last page, and is announced to screen readers. New styling class `.dt-pagination-summary`, and a new exported type `PaginationSummary`.
- Development warnings for props that would otherwise fail silently ([#19](https://github.com/HassanAarish/dynamic-table-pkg/issues/19)): invalid or duplicate columns, `data` entries that aren't objects, both or neither of `data` and `fetchData`, and a `defaultSort` or `sort` key that isn't a sortable column. They start with `[dynamic-table-pkg]`, appear once per table, and never appear in production builds.

### Changed

- Rows no longer need an `id` of type string or number to satisfy TypeScript, so row types such as `{ _id: ObjectId }` or `{ id: bigint }` are accepted.

### Fixed

- An unsorted table with a column that has no `key` no longer crashes with "Cannot read properties of null (reading 'direction')". `columns` or `data` that isn't an array, and `null` rows, now render an empty table or empty cells instead of crashing, with a development warning explaining the problem ([#19](https://github.com/HassanAarish/dynamic-table-pkg/issues/19)).

## [0.3.1] - 2026-12-03

### Fixed

- Importing the package into a React Server Component, such as a Next.js App Router page, no longer crashes with "useState only works in Client Components". The built files now start with the `"use client"` directive, and the build fails if it's ever missing. ([#11](https://github.com/HassanAarish/dynamic-table-pkg/issues/11))

### Changed

- The README now explains how to use the table in the Next.js App Router.
- The live demo now uses 0.3.0 and shows column sorting, client-side and server-side.

## [0.3.0] - 2026-12-03

### Added

- **Column sorting** ([#6](https://github.com/HassanAarish/dynamic-table-pkg/issues/6)). Mark columns with `sortable: true`, and clicking a header cycles ascending → descending → unsorted. Changing the sort goes back to page 1.
  - **Client-side:** all rows are sorted before pagination. Numbers sort numerically, text in natural order ("Item 2" before "Item 10", ignoring case), dates by time and booleans `false` first, with empty values always last. `sortFn` sets a custom order.
  - **Server-side:** `fetchData` receives the sort as a third argument, `(page, pageSize, sort)`. Existing two-argument functions keep working.
  - New props: `defaultSort` and `onSortChange`. New exported types: `SortState` and `SortDirection`.
  - Accessible: sortable headers are buttons (keyboard-friendly) and header cells get `aria-sort`.
  - New styling classes: `.dt-sort-button`, `.dt-sort-active` and `.dt-sort-icon`.

### Changed

- `fetchData` is now always called with three arguments. The third is the current sort, or `null` when unsorted.

## [0.2.0] - 2026-12-02

### Added

- When `fetchData` fails, the table now shows an accessible error row ("Failed to load data.") with a **Retry** button, instead of "No data available" or the previous page's rows. Retry loads the same page and page size again. ([#7](https://github.com/HassanAarish/dynamic-table-pkg/issues/7), [#9](https://github.com/HassanAarish/dynamic-table-pkg/pull/9), thanks [@snehaapratap](https://github.com/snehaapratap)!)
- New optional props: `onError(error)` to report or log failures, and `renderError(error, retry)` to show your own error content.
- New styling classes: `.dt-error` (the error cell) and `.dt-retry` (the default Retry button).

### Changed

- Failed requests are no longer logged with `console.error` automatically. The error is shown in the table and passed to `onError`, so use `onError` if you want to log or report it.

## [0.1.4] - 2026-12-01

### Added

- A [live demo](https://stackblitz.com/github/HassanAarish/dynamic-table-pkg/tree/main/examples/demo?file=src%2FApp.tsx) that runs in the browser on StackBlitz, showing client-side and server-side pagination. Its source is in [`examples/demo`](https://github.com/HassanAarish/dynamic-table-pkg/tree/main/examples/demo).
- A screenshot and a link to the live demo at the top of the README.

### Fixed

- Links in the README (license, contributing guide, changelog, etc.) now use full GitHub addresses, so they also work on the npm package page.

### Maintenance

- Dependabot also keeps the demo app up to date, including the `dynamic-table-pkg` version it uses.

## [0.1.3] - 2026-12-01

### Added

- Releases are now published from GitHub Actions with [npm provenance](https://docs.npmjs.com/generating-provenance-statements), so you can verify on npm that each version was built from this repository.

### Changed

- In `package.json` `exports`, the `types` entry now comes first, as TypeScript recommends, so type definitions are always found.
- `package.json` itself is now exported, so tools can read `dynamic-table-pkg/package.json`.

### Maintenance

- Releases are published to npm automatically when a GitHub release is published, using npm trusted publishing (no npm tokens).
- Added Dependabot, which opens weekly pull requests to keep dependencies and GitHub Actions up to date.
- Renamed `vite.config.ts` to `vite.config.mts`. This stops a Vite warning during builds and doesn't affect people who install the package.

## [0.1.2] - 2026-12-01

### Fixed

- The rows-per-page selector no longer disappears when all rows fit on one page. Users can now switch back to a smaller page size. ([#1](https://github.com/HassanAarish/dynamic-table-pkg/issues/1))
- When `data` gets shorter (for example after filtering), the table moves to the last page that still exists instead of showing an empty table. `onPageChange` is called with the new page. ([#2](https://github.com/HassanAarish/dynamic-table-pkg/issues/2))
- With `fetchData`, a slow response for a page the user has already left no longer overwrites the newer page's rows. ([#3](https://github.com/HassanAarish/dynamic-table-pkg/issues/3))
- Each table's rows-per-page selector now has a unique `id`, so several tables on one page no longer produce duplicate ids. ([#4](https://github.com/HassanAarish/dynamic-table-pkg/issues/4))
- A `fetchData` function that throws synchronously is now handled like a failed request instead of crashing the table.

## [0.1.1] - 2026-12-01

### Fixed

- The stylesheet (`dist/dynamic-table-pkg.css`) no longer includes Tailwind's global reset (Preflight). Importing it used to restyle the host app's `html`, `body`, headings, buttons and other elements. A small reset that applies only to the table and pagination elements replaces it.

### Added

- `LICENSE`, `CHANGELOG.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` and `SECURITY.md`.
- GitHub issue templates, a pull request template and a CI workflow that type-checks, tests and builds every pull request.
- A starter test suite for `DynamicTable`.

### Changed

- Upgraded all dev dependencies to their latest versions, including TypeScript 7, Vite 8.4, Vitest 5 and jsdom 31. `npm install` now works on a fresh clone without `--legacy-peer-deps`.
- Added `@typescript/typescript6`, because `vite-plugin-dts` still needs the TypeScript 6 compiler API to generate type definitions.
- Developing the package now needs Node.js 22.22 or newer (`.nvmrc` included). This doesn't affect people who install the package.
- `npm test` now runs once and exits. Use `npm run test:watch` for watch mode.

## [0.1.0] - 2026-05-09

### Added

- First release.
- `DynamicTable` component with client-side (`data`) and server-side (`fetchData`) pagination.
- `Pagination` component with page-size selector and ellipsis handling.
- Loading and empty states.
- Custom cell renderers via `Column.render`.
- TypeScript type definitions (`DynamicTableProps`, `PaginationProps`, `Column`).
- Default styles built with Tailwind CSS v4.

[Unreleased]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.4.2...HEAD
[0.4.2]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.1.4...v0.2.0
[0.1.4]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/HassanAarish/dynamic-table-pkg/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/HassanAarish/dynamic-table-pkg/releases/tag/v0.1.0
