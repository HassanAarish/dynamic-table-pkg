// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column, SortState } from "../../types";

// MongoDB-style rows: identified by _id, with no id field
interface Doc {
  _id: string;
  name: string;
}

const docs: Doc[] = [
  { _id: "c3", name: "Charlie" },
  { _id: "a1", name: "Alice" },
  { _id: "b2", name: "Bob" },
];

// An uncontrolled input per row: its typed value lives in the DOM, so it only
// stays with the right person if the row keeps its key when rows move.
const columns: Column<Doc>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "note", header: "Note", render: (row) => <input aria-label={`Note for ${row.name}`} /> },
];

const note = (name: string) => screen.getByLabelText<HTMLInputElement>(`Note for ${name}`);
const sortByName = () => fireEvent.click(screen.getByRole("button", { name: /^Name/ }));

afterEach(cleanup);

describe("row keys", () => {
  test("with rowKey, a row keeps its state when sorting moves it", () => {
    render(<DynamicTable columns={columns} data={docs} rowKey="_id" />);
    fireEvent.change(note("Charlie"), { target: { value: "call back" } });

    sortByName(); // Alice, Bob, Charlie: Charlie moves from first to last
    expect(note("Charlie").value).toBe("call back");
    expect(note("Alice").value).toBe("");
  });

  test("getRowKey works the same way", () => {
    render(<DynamicTable columns={columns} data={docs} getRowKey={(row) => row._id} />);
    fireEvent.change(note("Charlie"), { target: { value: "call back" } });

    sortByName();
    expect(note("Charlie").value).toBe("call back");
    expect(note("Alice").value).toBe("");
  });

  test("without a key, rows fall back to their position (the problem rowKey solves)", () => {
    render(<DynamicTable columns={columns} data={docs} />);
    fireEvent.change(note("Charlie"), { target: { value: "call back" } });

    sortByName();
    // The first row's input is reused for Alice, so the note ends up on the wrong person
    expect(note("Alice").value).toBe("call back");
  });

  test("with rowKey, server-side rows keep their state across refetches", async () => {
    const fetchData = async (_page: number, _size: number, sort: SortState | null) => {
      const rows = sort ? [...docs].sort((a, b) => a.name.localeCompare(b.name)) : docs;
      // New objects on every request, as from a real API
      return { rows: rows.map((row) => ({ ...row })), totalCount: rows.length };
    };
    render(<DynamicTable columns={columns} fetchData={fetchData} rowKey="_id" loading={false} />);
    await waitFor(() => expect(note("Charlie")).toBeTruthy());
    fireEvent.change(note("Charlie"), { target: { value: "call back" } });

    sortByName();
    await waitFor(() => expect(screen.getAllByRole("textbox")[0]).toBe(note("Alice")));
    expect(note("Charlie").value).toBe("call back");
    expect(note("Alice").value).toBe("");
  });

  test("rows with an id field are still keyed by it, as before", () => {
    const people = docs.map(({ _id, name }) => ({ id: _id, name }));
    const cols: Column<(typeof people)[number]>[] = [
      { key: "name", header: "Name", sortable: true },
      { key: "note", header: "Note", render: (row) => <input aria-label={`Note for ${row.name}`} /> },
    ];
    render(<DynamicTable columns={cols} data={people} />);
    fireEvent.change(note("Charlie"), { target: { value: "call back" } });

    sortByName();
    expect(note("Charlie").value).toBe("call back");
  });
});
