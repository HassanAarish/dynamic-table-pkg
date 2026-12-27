// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column, SortState } from "../../types";

interface Row {
  id: number;
  name: string;
}

const columns: Column<Row>[] = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name", sortable: true },
];

/** A fetchData that answers any page with one labelled row, out of 100 rows in total. */
const makeFetch = (label: string) =>
  vi.fn(async (page: number, _pageSize: number, _sort: SortState | null) => ({
    rows: [{ id: page, name: `${label} page ${page}` }],
    totalCount: 100,
  }));

const currentPageButton = () => document.querySelector('[aria-current="page"]')?.textContent;

afterEach(cleanup);

describe("a new fetchData (#43)", () => {
  test("goes back to page 1 without requesting the old page from the new function", async () => {
    const fetchA = makeFetch("A");
    const fetchB = makeFetch("B");
    const onPageChange = vi.fn();
    const { rerender } = render(
      <DynamicTable columns={columns} fetchData={fetchA} pageSize={10} onPageChange={onPageChange} />
    );
    await screen.findByText("A page 1");
    fireEvent.click(screen.getByLabelText("Page 3"));
    await screen.findByText("A page 3");
    onPageChange.mockClear();

    rerender(<DynamicTable columns={columns} fetchData={fetchB} pageSize={10} onPageChange={onPageChange} />);

    await screen.findByText("B page 1");
    expect(fetchB.mock.calls).toEqual([[1, 10, null]]);
    expect(currentPageButton()).toBe("1");
    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(1);
  });

  test("keeps the sort and page size", async () => {
    const fetchA = makeFetch("A");
    const fetchB = makeFetch("B");
    const sort: SortState = { key: "name", direction: "desc" };
    const { rerender } = render(
      <DynamicTable columns={columns} fetchData={fetchA} pageSize={20} defaultSort={sort} />
    );
    await screen.findByText("A page 1");
    fireEvent.click(screen.getByLabelText("Page 2"));
    await screen.findByText("A page 2");

    rerender(<DynamicTable columns={columns} fetchData={fetchB} pageSize={20} defaultSort={sort} />);

    await screen.findByText("B page 1");
    expect(fetchB.mock.calls).toEqual([[1, 20, sort]]);
  });

  test("on page 1, just loads with the new function and doesn't report a page change", async () => {
    const fetchA = makeFetch("A");
    const fetchB = makeFetch("B");
    const onPageChange = vi.fn();
    const { rerender } = render(
      <DynamicTable columns={columns} fetchData={fetchA} onPageChange={onPageChange} />
    );
    await screen.findByText("A page 1");

    rerender(<DynamicTable columns={columns} fetchData={fetchB} onPageChange={onPageChange} />);

    await screen.findByText("B page 1");
    expect(fetchB.mock.calls).toEqual([[1, 10, null]]);
    expect(onPageChange).not.toHaveBeenCalled();
  });

  test("leaves a controlled page to the parent", async () => {
    const fetchA = makeFetch("A");
    const fetchB = makeFetch("B");
    const onPageChange = vi.fn();
    const { rerender } = render(
      <DynamicTable columns={columns} fetchData={fetchA} page={3} onPageChange={onPageChange} />
    );
    await screen.findByText("A page 3");

    rerender(<DynamicTable columns={columns} fetchData={fetchB} page={3} onPageChange={onPageChange} />);

    await screen.findByText("B page 3");
    expect(fetchB.mock.calls).toEqual([[3, 10, null]]);
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

describe("reloadKey (#44)", () => {
  test("loads the current page again with the same page size and sort", async () => {
    const fetchData = makeFetch("A");
    const onPageChange = vi.fn();
    const sort: SortState = { key: "name", direction: "asc" };
    const { rerender } = render(
      <DynamicTable
        columns={columns}
        fetchData={fetchData}
        pageSize={5}
        defaultSort={sort}
        reloadKey={0}
        onPageChange={onPageChange}
      />
    );
    await screen.findByText("A page 1");
    fireEvent.click(screen.getByLabelText("Page 2"));
    await screen.findByText("A page 2");
    fetchData.mockClear();
    onPageChange.mockClear();

    rerender(
      <DynamicTable
        columns={columns}
        fetchData={fetchData}
        pageSize={5}
        defaultSort={sort}
        reloadKey={1}
        onPageChange={onPageChange}
      />
    );

    await waitFor(() => expect(fetchData.mock.calls).toEqual([[2, 5, sort]]));
    expect(currentPageButton()).toBe("2");
    expect(onPageChange).not.toHaveBeenCalled();
  });

  test("doesn't reload when re-rendered with the same key", async () => {
    const fetchData = makeFetch("A");
    const { rerender } = render(<DynamicTable columns={columns} fetchData={fetchData} reloadKey="v1" />);
    await screen.findByText("A page 1");

    rerender(<DynamicTable columns={columns} fetchData={fetchData} reloadKey="v1" />);
    rerender(<DynamicTable columns={columns} fetchData={fetchData} reloadKey="v1" />);

    // Give any extra request a chance to start before checking there was none
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchData).toHaveBeenCalledTimes(1);
  });

  test("shows the reloaded rows, e.g. a newly added one", async () => {
    let rows: Row[] = [{ id: 1, name: "First" }];
    const fetchData = vi.fn(async () => ({ rows, totalCount: rows.length }));
    const { rerender } = render(<DynamicTable columns={columns} fetchData={fetchData} reloadKey={0} />);
    await screen.findByText("First");

    rows = [...rows, { id: 2, name: "Added" }];
    rerender(<DynamicTable columns={columns} fetchData={fetchData} reloadKey={1} />);

    await screen.findByText("Added");
    expect(screen.getByText("First")).toBeTruthy();
  });
});
