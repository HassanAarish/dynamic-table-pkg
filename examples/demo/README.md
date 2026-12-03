# dynamic-table-pkg demo

A small React app showing [dynamic-table-pkg](https://www.npmjs.com/package/dynamic-table-pkg) in action:

- **Client-side pagination**: 48 users passed in with `data`, with sortable columns, a search filter and custom cell renderers.
- **Server-side pagination**: products loaded one page at a time with `fetchData` from a pretend API with a random delay; sorting is done by the pretend API.

## Open it online

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/HassanAarish/dynamic-table-pkg/tree/main/examples/demo?file=src%2FApp.tsx)

## Run it locally

```bash
cd examples/demo
npm install
npm run dev
```

Then open the address Vite prints, usually http://localhost:5173.

The demo installs the published package from npm, so it shows exactly what users get.

## Files

| File              | What's in it                                                |
| :---------------- | :---------------------------------------------------------- |
| `src/App.tsx`     | Both examples: column definitions, search, and the tables   |
| `src/fakeApi.ts`  | The pretend server endpoint used by the server-side example |
| `src/data.ts`     | The made-up users and products                              |
| `src/main.tsx`    | Entry point; imports the package's stylesheet               |
| `src/demo.css`    | Styles for the demo page and the custom cell content        |
