// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column, SortState } from "../../types";

interface Row {
  id: number;
  name: string;
  age: number;
}

const columns: Column<Row>[] = [
  { key: "name", header: "Name", sortable: true },
  { key: "age", header: "Age", sortable: true },
  { key: "id", header: "ID" },
];

// Names in non-alphabetical order, ages chosen so sorting by age differs from by name
const rows: Row[] = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  name: `Person ${String.fromCharCode(76 - i)}`, // Person L, K, J … A
  age: ((i * 7) % 12) + 20,
}));

/** Names of the visible rows, top to bottom. */
const visibleNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent);

const header = (name: string) => screen.getByRole("columnheader", { name: new RegExp(name) });
const sortButton = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

afterEach(cleanup);

describe("column sorting (client-side)", () => {
  test("only sortable columns get a sort button and aria-sort", () => {
    render(<DynamicTable columns={columns} data={rows} pageSize={5} />);
    expect(sortButton("Name")).toBeTruthy();
    expect(header("Name").getAttribute("aria-sort")).toBe("none");
    expect(within(header("ID")).queryByRole("button")).toBeNull();
    expect(header("ID").hasAttribute("aria-sort")).toBe(false);
  });

  test("clicking cycles ascending → descending → unsorted", () => {
    render(<DynamicTable columns={columns} data={rows} pageSize={3} />);
    expect(visibleNames()).toEqual(["Person L", "Person K", "Person J"]); // original order

    fireEvent.click(sortButton("Name"));
    expect(header("Name").getAttribute("aria-sort")).toBe("ascending");
    expect(visibleNames()).toEqual(["Person A", "Person B", "Person C"]);

    fireEvent.click(sortButton("Name"));
    expect(header("Name").getAttribute("aria-sort")).toBe("descending");
    expect(visibleNames()).toEqual(["Person L", "Person K", "Person J"]);

    fireEvent.click(sortButton("Name"));
    expect(header("Name").getAttribute("aria-sort")).toBe("none");
    expect(visibleNames()).toEqual(["Person L", "Person K", "Person J"]);
  });

  test("sorts all rows before paginating, not just the visible page", () => {
    render(<DynamicTable columns={columns} data={rows} pageSize={5} />);
    fireEvent.click(sortButton("Age"));
    const youngest = [...rows].sort((a, b) => a.age - b.age).slice(0, 5).map((r) => r.name);
    expect(visibleNames()).toEqual(youngest);
  });

  test("changing the sort goes back to page 1 and reports it", () => {
    const onPageChange = vi.fn();
    const onSortChange = vi.fn();
    render(<DynamicTable columns={columns} data={rows} pageSize={5} onPageChange={onPageChange} onSortChange={onSortChange} />);

    fireEvent.click(screen.getByLabelText("Page 3"));
    expect(onPageChange).toHaveBeenLastCalledWith(3);

    fireEvent.click(sortButton("Name"));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "name", direction: "asc" });
    expect(screen.getByLabelText("Page 1").getAttribute("aria-current")).toBe("page");
    expect(visibleNames()[0]).toBe("Person A");
  });

  test("switching to another column starts ascending, and unsorting reports null", () => {
    const onSortChange = vi.fn();
    render(<DynamicTable columns={columns} data={rows} onSortChange={onSortChange} />);
    fireEvent.click(sortButton("Name"));
    fireEvent.click(sortButton("Age"));
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "age", direction: "asc" });
    expect(header("Name").getAttribute("aria-sort")).toBe("none");
    fireEvent.click(sortButton("Age"));
    fireEvent.click(sortButton("Age"));
    expect(onSortChange).toHaveBeenLastCalledWith(null);
  });

  test("defaultSort sets the initial order", () => {
    render(<DynamicTable columns={columns} data={rows} pageSize={2} defaultSort={{ key: "name", direction: "desc" }} />);
    expect(header("Name").getAttribute("aria-sort")).toBe("descending");
    expect(visibleNames()).toEqual(["Person L", "Person K"]);
  });

  test("uses a column's sortFn", () => {
    const custom: Column<Row>[] = [
      // sort by the last letter only, reversed alphabet
      { key: "name", header: "Name", sortable: true, sortFn: (a, b) => b.name.localeCompare(a.name) },
    ];
    render(<DynamicTable columns={custom} data={rows} pageSize={2} />);
    fireEvent.click(sortButton("Name"));
    expect(visibleNames()).toEqual(["Person L", "Person K"]);
  });

  test("sort buttons work from the keyboard (they are real buttons)", () => {
    render(<DynamicTable columns={columns} data={rows} />);
    const button = sortButton("Name");
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
  });
});

describe("column sorting (server-side)", () => {
  test("passes the sort to fetchData and refetches from page 1 when it changes", async () => {
    const fetchData = vi.fn(async (page: number, pageSize: number, sort: SortState | null) => ({
      rows: [{ id: page, name: `p${page} ${sort ? `${sort.key}-${sort.direction}` : "unsorted"}`, age: 30 }],
      totalCount: 30,
    }));
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={10} />);
    await screen.findByText("p1 unsorted");

    fireEvent.click(screen.getByLabelText("Page 2"));
    await screen.findByText("p2 unsorted");

    fireEvent.click(sortButton("Name"));
    await screen.findByText("p1 name-asc");
    expect(fetchData).toHaveBeenLastCalledWith(1, 10, { key: "name", direction: "asc" });
    expect(fetchData.mock.calls.map((c) => c[0])).toEqual([1, 2, 1]); // no extra fetch of page 2 sorted
  });

  test("server-side rows are shown as returned (not re-sorted in the browser)", async () => {
    const fetchData = vi.fn(async () => ({
      rows: [
        { id: 1, name: "Zed", age: 1 },
        { id: 2, name: "Amy", age: 2 },
      ],
      totalCount: 2,
    }));
    render(<DynamicTable columns={columns} fetchData={fetchData} />);
    await screen.findByText("Zed");
    fireEvent.click(sortButton("Name"));
    await waitFor(() => expect(fetchData).toHaveBeenCalledTimes(2));
    await screen.findByText("Zed");
    expect(visibleNames()).toEqual(["Zed", "Amy"]);
  });

  test("a two-argument fetchData still works (the sort argument is optional to use)", async () => {
    const legacy = async (page: number, pageSize: number) => ({ rows: [{ id: 1, name: `legacy ${page}/${pageSize}`, age: 1 }], totalCount: 1 });
    render(<DynamicTable columns={columns} fetchData={legacy} />);
    await screen.findByText("legacy 1/10");
  });
});
