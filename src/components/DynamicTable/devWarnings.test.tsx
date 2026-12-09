// @vitest-environment jsdom
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import { findPropProblems } from "../../utils/devWarnings";
import type { Column } from "../../types";

interface User {
  id: number;
  name: string;
}

const columns: Column<User>[] = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name", sortable: true },
];
const users: User[] = [{ id: 1, name: "Alice" }];
const fetchData = async () => ({ rows: users, totalCount: 1 });

/** The table, with props the types wouldn't allow, as plain JavaScript code could pass. */
const LooseTable = DynamicTable as unknown as (props: Record<string, unknown>) => ReturnType<typeof DynamicTable>;

let warn: MockInstance<typeof console.warn>;
const warnings = () => warn.mock.calls.map((call) => String(call[0]));

beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  warn.mockRestore();
  vi.unstubAllEnvs();
});

describe("development warnings", () => {
  test("valid props don't warn", () => {
    render(<DynamicTable columns={columns} data={users} defaultSort={{ key: "name", direction: "asc" }} />);
    render(<DynamicTable columns={columns} fetchData={fetchData} sort={null} />);
    expect(warnings()).toEqual([]);
  });

  test.each([
    ["columns as strings", { columns: ["id", "name"], data: users }, /Column 0 should be an object like \{ key: "name", header: "Name" \}, but received "id"/],
    ["columns not an array", { columns: { id: "ID" }, data: users }, /`columns` should be an array of column objects, but received an object/],
    ["a column without a key", { columns: [{ header: "Name" }], data: users }, /Column 0 has no `key`/],
    ["a column without a header", { columns: [{ key: "name" }], data: users }, /Column 0 \("name"\) has no `header`/],
    ["duplicate column keys", { columns: [...columns, { key: "name", header: "Full name" }], data: users }, /Two columns have the key "name"/],
    ["rows as React elements", { columns, data: [<tr key="1"><td>Alice</td></tr>] }, /Row 0 of `data` should be an object .* but received a React element/],
    ["rows as strings", { columns, data: [users[0], "Bob"] }, /Row 1 of `data` .* but received "Bob"/],
    ["data not an array", { columns, data: { rows: users } }, /`data` should be an array of row objects, but received an object/],
    ["both data and fetchData", { columns, data: users, fetchData }, /Both `data` and `fetchData` were passed/],
    ["neither data nor fetchData", { columns }, /Neither `data` nor `fetchData` was passed/],
    ["defaultSort on a column that isn't sortable", { columns, data: users, defaultSort: { key: "id", direction: "asc" } }, /`defaultSort` uses the key "id", which isn't a column with `sortable: true`/],
    ["defaultSort on a missing column", { columns, data: users, defaultSort: { key: "email", direction: "asc" } }, /`defaultSort` uses the key "email"/],
    ["a controlled sort on a column that isn't sortable", { columns, data: users, sort: { key: "id", direction: "desc" } }, /`sort` uses the key "id"/],
  ])("%s", (_case, props, message) => {
    render(<LooseTable {...props} />);
    expect(warnings().some((warning) => message.test(warning))).toBe(true);
    for (const warning of warnings()) expect(warning).toMatch(/^\[dynamic-table-pkg\] /);
    expect(new Set(warnings()).size).toBe(warnings().length); // each one once
  });

  test("tables with invalid props render instead of crashing", () => {
    render(<LooseTable columns={[{ header: "Name" }]} data={users} />);
    expect(document.querySelector(".dt-th")?.textContent).toBe("Name"); // no key, no sort
    cleanup();

    render(<LooseTable columns={{ id: "ID" }} data={users} />);
    expect(document.querySelector(".dt-table")).toBeTruthy();
    cleanup();

    render(<LooseTable columns={columns} data={{ rows: users }} />);
    expect(document.querySelector(".dt-empty")?.textContent).toBe("No data available");
    cleanup();

    render(<LooseTable columns={columns} data={[null, users[0]]} />);
    expect(document.querySelectorAll(".dt-tr")).toHaveLength(2);
  });

  test("each warning is logged once per table, not on every render", () => {
    const badColumns = [{ key: "name" }];
    const { rerender } = render(<LooseTable columns={badColumns} data={users} />);
    rerender(<LooseTable columns={[{ key: "name" }]} data={[...users]} />);
    rerender(<LooseTable columns={[{ key: "name" }]} data={[...users]} pageSize={5} />);
    expect(warnings()).toHaveLength(1);
  });

  test("once in StrictMode too", () => {
    render(
      <StrictMode>
        <LooseTable columns={[{ key: "name" }]} data={users} />
      </StrictMode>
    );
    expect(warnings()).toHaveLength(1);
  });

  test("a new problem after a change is still reported", () => {
    const { rerender } = render(<LooseTable columns={[{ key: "name" }]} data={users} />);
    rerender(<LooseTable columns={[{ key: "name" }]} data={["Bob"]} />);
    expect(warnings()).toHaveLength(2);
    expect(warnings()[1]).toMatch(/Row 0 of `data`/);
  });

  test("each table warns for itself", () => {
    render(<LooseTable columns={[{ key: "name" }]} data={users} />);
    render(<LooseTable columns={[{ key: "name" }]} data={users} />);
    expect(warnings()).toHaveLength(2);
  });

  test("never warns in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    render(<LooseTable columns={["id", "id"]} data={[<tr key="1" />]} fetchData={fetchData} defaultSort={{ key: "x", direction: "asc" }} />);
    expect(warnings()).toEqual([]);
  });
});

describe("findPropProblems", () => {
  test("lists several problems at once", () => {
    const problems = findPropProblems({ columns: ["id", { key: "id" }], data: "users", fetchData: undefined });
    expect(problems).toEqual([
      '[dynamic-table-pkg] Column 0 should be an object like { key: "name", header: "Name" }, but received "id".',
      '[dynamic-table-pkg] Column 1 ("id") has no `header`.',
      '[dynamic-table-pkg] `data` should be an array of row objects, but received "users".',
    ]);
  });

  test("class instances, such as database documents, are fine as rows", () => {
    class Doc {
      constructor(public id: number) {}
    }
    expect(findPropProblems({ columns, data: [new Doc(1), Object.create(null)], fetchData: undefined })).toEqual([]);
  });

  test("only the first bad row is reported, so large data doesn't flood the console", () => {
    const problems = findPropProblems({ columns, data: ["a", "b", "c"], fetchData: undefined });
    expect(problems).toHaveLength(1);
  });
});
