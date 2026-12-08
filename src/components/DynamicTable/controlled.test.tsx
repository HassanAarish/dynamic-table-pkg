// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column, SortState } from "../../types";

interface User {
  id: number;
  name: string;
}

const columns: Column<User>[] = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name", sortable: true },
];

/** The rows an app would have for one page, e.g. from a database query. */
const pageOf = (page: number, size: number, total = 312): User[] =>
  Array.from({ length: Math.max(0, Math.min(size, total - (page - 1) * size)) }, (_, i) => {
    const id = (page - 1) * size + i + 1;
    return { id, name: `User ${id}` };
  });

/** Names of the visible rows, top to bottom. */
const visibleNames = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[1]?.textContent);

const currentPageButton = () =>
  within(screen.getByRole("navigation")).getByRole("button", { current: "page" }).textContent;

const pageSizeSelect = () => screen.getByRole("combobox") as HTMLSelectElement;

afterEach(cleanup);

describe("already-paged data (data + totalCount)", () => {
  test("shows the rows exactly as given, with pages counted from totalCount", () => {
    const rows = pageOf(3, 25);
    render(<DynamicTable columns={columns} data={rows} totalCount={312} page={3} pageSize={25} pageSizeOptions={[10, 25, 50]} />);

    expect(visibleNames()).toEqual(rows.map((row) => row.name)); // not sliced: all 25 rows of page 3
    expect(currentPageButton()).toBe("3");
    expect(screen.getByLabelText("Page 13")).toBeTruthy(); // 312 / 25 → 13 pages
    expect(screen.queryByLabelText("Page 14")).toBeNull();
    expect(pageSizeSelect().value).toBe("25");
  });

  test("changing the page only calls onPageChange; the table waits for the parent", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <DynamicTable columns={columns} data={pageOf(3, 25)} totalCount={312} page={3} pageSize={25} onPageChange={onPageChange} />
    );

    fireEvent.click(screen.getByLabelText("Next page"));
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith(4);
    expect(currentPageButton()).toBe("3"); // unchanged until the parent passes page={4}
    expect(visibleNames()[0]).toBe("User 51");

    rerender(
      <DynamicTable columns={columns} data={pageOf(4, 25)} totalCount={312} page={4} pageSize={25} onPageChange={onPageChange} />
    );
    expect(currentPageButton()).toBe("4");
    expect(visibleNames()[0]).toBe("User 76");
  });

  test("changing the page size only calls onPageSizeChange", () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    render(
      <DynamicTable
        columns={columns}
        data={pageOf(3, 25)}
        totalCount={312}
        page={3}
        pageSize={25}
        pageSizeOptions={[10, 25, 50]}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );

    fireEvent.change(pageSizeSelect(), { target: { value: "50" } });
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
    expect(onPageChange).not.toHaveBeenCalled(); // the parent resets the page in the same update
    expect(pageSizeSelect().value).toBe("25");
    expect(currentPageButton()).toBe("3");
  });

  test("rows aren't sorted by the table: sorting is reported for the app to query", () => {
    const onSortChange = vi.fn();
    const onPageChange = vi.fn();
    // Given in descending order, as the app's query returned them
    const rows = pageOf(2, 5).reverse();
    render(
      <DynamicTable
        columns={columns}
        data={rows}
        totalCount={20}
        page={2}
        pageSize={5}
        sort={{ key: "name", direction: "desc" }}
        onSortChange={onSortChange}
        onPageChange={onPageChange}
      />
    );
    expect(visibleNames()).toEqual(rows.map((row) => row.name));
    expect(screen.getByRole("columnheader", { name: /Name/ }).getAttribute("aria-sort")).toBe("descending");

    fireEvent.click(screen.getByRole("button", { name: /^Name/ }));
    expect(onSortChange).toHaveBeenCalledWith(null); // desc → unsorted
    expect(onPageChange).not.toHaveBeenCalled();
    expect(screen.getByRole("columnheader", { name: /Name/ }).getAttribute("aria-sort")).toBe("descending");
  });

  test("a page past the end isn't changed by the table", () => {
    const onPageChange = vi.fn();
    render(<DynamicTable columns={columns} data={[]} totalCount={312} page={99} pageSize={25} onPageChange={onPageChange} />);
    expect(screen.getByText("No data available")).toBeTruthy();
    expect(onPageChange).not.toHaveBeenCalled();
  });

  test("without page, the table keeps its own page and reports it", () => {
    const onPageChange = vi.fn();
    render(<DynamicTable columns={columns} data={pageOf(1, 10)} totalCount={45} pageSize={10} onPageChange={onPageChange} />);
    expect(currentPageButton()).toBe("1");
    expect(screen.getByLabelText("Page 5")).toBeTruthy();

    fireEvent.click(screen.getByLabelText("Page 2"));
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(currentPageButton()).toBe("2");
  });

  test("works end to end with a parent that keeps the page, size and sort (like URL search params)", async () => {
    const all = pageOf(1, 30, 30);
    function UsersPage() {
      const [query, setQuery] = useState<{ page: number; size: number; sort: SortState | null }>({ page: 1, size: 10, sort: null });
      // What a server would do for this query
      const sorted = query.sort?.direction === "desc" ? [...all].reverse() : all;
      const rows = sorted.slice((query.page - 1) * query.size, query.page * query.size);
      return (
        <DynamicTable
          columns={columns}
          data={rows}
          totalCount={all.length}
          page={query.page}
          pageSize={query.size}
          pageSizeOptions={[10, 20]}
          sort={query.sort}
          onPageChange={(page) => setQuery((q) => ({ ...q, page }))}
          onPageSizeChange={(size) => setQuery((q) => ({ ...q, size, page: 1 }))}
          onSortChange={(sort) => setQuery((q) => ({ ...q, sort, page: 1 }))}
        />
      );
    }
    render(<UsersPage />);
    expect(visibleNames()[0]).toBe("User 1");

    fireEvent.click(screen.getByLabelText("Page 3"));
    expect(visibleNames()[0]).toBe("User 21");
    expect(currentPageButton()).toBe("3");

    fireEvent.click(screen.getByRole("button", { name: /^Name/ })); // asc
    fireEvent.click(screen.getByRole("button", { name: /^Name/ })); // desc
    expect(currentPageButton()).toBe("1");
    expect(visibleNames()[0]).toBe("User 30");

    fireEvent.change(pageSizeSelect(), { target: { value: "20" } });
    await waitFor(() => expect(visibleNames()).toHaveLength(20));
    expect(screen.queryByLabelText("Page 3")).toBeNull();
  });
});

describe("controlled page and sort with client-side data", () => {
  const all = pageOf(1, 12, 12);

  test("page picks which slice of data is shown", () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<DynamicTable columns={columns} data={all} page={2} pageSize={5} onPageChange={onPageChange} />);
    expect(visibleNames()).toEqual(["User 6", "User 7", "User 8", "User 9", "User 10"]);

    fireEvent.click(screen.getByLabelText("Page 3"));
    expect(onPageChange).toHaveBeenCalledWith(3);
    expect(visibleNames()[0]).toBe("User 6");

    rerender(<DynamicTable columns={columns} data={all} page={3} pageSize={5} onPageChange={onPageChange} />);
    expect(visibleNames()).toEqual(["User 11", "User 12"]);
  });

  test("sort is applied to the data, and header clicks only call onSortChange", () => {
    const onSortChange = vi.fn();
    const { rerender } = render(
      <DynamicTable columns={columns} data={all} pageSize={5} sort={{ key: "id", direction: "desc" }} onSortChange={onSortChange} />
    );
    expect(visibleNames()[0]).toBe("User 12");

    fireEvent.click(screen.getByRole("button", { name: /^Name/ }));
    expect(onSortChange).toHaveBeenCalledWith({ key: "name", direction: "asc" });
    expect(visibleNames()[0]).toBe("User 12");

    rerender(<DynamicTable columns={columns} data={all} pageSize={5} sort={null} onSortChange={onSortChange} />);
    expect(visibleNames()[0]).toBe("User 1");
  });

  test("an uncontrolled page still goes back to page 1 when the controlled sort changes", () => {
    const onPageChange = vi.fn();
    render(
      <DynamicTable columns={columns} data={all} pageSize={5} sort={null} onSortChange={() => {}} onPageChange={onPageChange} />
    );
    fireEvent.click(screen.getByLabelText("Page 2"));
    fireEvent.click(screen.getByRole("button", { name: /^Name/ }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(currentPageButton()).toBe("1");
  });
});

describe("controlled page and sort with fetchData", () => {
  test("fetchData gets the controlled page, size and sort, and changes only call the callbacks", async () => {
    const fetchData = vi.fn(async (page: number, size: number) => ({ rows: pageOf(page, size, 40), totalCount: 40 }));
    const onPageChange = vi.fn();
    const sort: SortState = { key: "name", direction: "asc" };
    const { rerender } = render(
      <DynamicTable columns={columns} fetchData={fetchData} page={2} pageSize={10} sort={sort} onPageChange={onPageChange} />
    );
    await waitFor(() => expect(visibleNames()[0]).toBe("User 11"));
    expect(fetchData).toHaveBeenCalledTimes(1);
    expect(fetchData).toHaveBeenLastCalledWith(2, 10, sort);

    fireEvent.click(screen.getByLabelText("Page 3"));
    expect(onPageChange).toHaveBeenCalledWith(3);
    expect(fetchData).toHaveBeenCalledTimes(1);

    // A new but equal sort object, as from re-rendering the parent, doesn't refetch
    rerender(
      <DynamicTable columns={columns} fetchData={fetchData} page={2} pageSize={10} sort={{ ...sort }} onPageChange={onPageChange} />
    );
    expect(fetchData).toHaveBeenCalledTimes(1);

    rerender(
      <DynamicTable columns={columns} fetchData={fetchData} page={3} pageSize={10} sort={{ ...sort }} onPageChange={onPageChange} />
    );
    await waitFor(() => expect(visibleNames()[0]).toBe("User 21"));
    expect(fetchData).toHaveBeenLastCalledWith(3, 10, sort);
  });

  test("totalCount is ignored with fetchData, which reports its own", async () => {
    const fetchData = vi.fn(async () => ({ rows: pageOf(1, 10, 30), totalCount: 30 }));
    render(<DynamicTable columns={columns} fetchData={fetchData} totalCount={999} pageSize={10} />);
    await waitFor(() => expect(screen.getByLabelText("Page 3")).toBeTruthy());
    expect(screen.queryByLabelText("Page 4")).toBeNull();
  });
});
