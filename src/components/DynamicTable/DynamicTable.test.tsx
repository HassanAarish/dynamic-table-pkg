// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column } from "../../types";

interface Row {
  id: number;
  name: string;
}

const columns: Column<Row>[] = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name" },
];

const makeRows = (n: number): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));

afterEach(cleanup);

describe("DynamicTable", () => {
  test("renders headers and rows", () => {
    render(<DynamicTable columns={columns} data={makeRows(3)} />);
    expect(screen.getByText("ID")).toBeTruthy();
    expect(screen.getByText("Name")).toBeTruthy();
    expect(screen.getByText("Row 3")).toBeTruthy();
  });

  test("shows the empty state when there is no data", () => {
    render(<DynamicTable columns={columns} data={[]} />);
    expect(screen.getByText("No data available")).toBeTruthy();
  });

  test("uses a column's render function", () => {
    const cols: Column<Row>[] = [
      { key: "name", header: "Name", render: (row) => `custom-${row.name}` },
    ];
    render(<DynamicTable columns={cols} data={makeRows(1)} />);
    expect(screen.getByText("custom-Row 1")).toBeTruthy();
  });

  test("paginates client-side data", () => {
    const onPageChange = vi.fn();
    render(
      <DynamicTable
        columns={columns}
        data={makeRows(12)}
        pageSize={5}
        onPageChange={onPageChange}
      />
    );
    expect(screen.getByText("Row 5")).toBeTruthy();
    expect(screen.queryByText("Row 6")).toBeNull();

    fireEvent.click(screen.getByLabelText("Page 2"));
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(screen.getByText("Row 6")).toBeTruthy();
    expect(screen.queryByText("Row 5")).toBeNull();
  });

  test("keeps the page-size selector when everything fits on one page", () => {
    const onPageSizeChange = vi.fn();
    render(
      <DynamicTable
        columns={columns}
        data={makeRows(12)}
        pageSize={5}
        pageSizeOptions={[5, 50]}
        onPageSizeChange={onPageSizeChange}
      />
    );
    const select = screen.getByLabelText("Rows per page:");
    fireEvent.change(select, { target: { value: "50" } });
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
    expect(screen.getByText("Row 12")).toBeTruthy();
    // Only one page now: no page buttons, but the selector is still there
    expect(screen.queryByLabelText("Page 1")).toBeNull();
    fireEvent.change(screen.getByLabelText("Rows per page:"), {
      target: { value: "5" },
    });
    expect(screen.queryByText("Row 12")).toBeNull();
    expect(screen.getByLabelText("Page 3")).toBeTruthy();
  });

  test("moves to the last valid page when data shrinks", async () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <DynamicTable columns={columns} data={makeRows(12)} pageSize={5} onPageChange={onPageChange} />
    );
    fireEvent.click(screen.getByLabelText("Page 3"));
    expect(screen.getByText("Row 11")).toBeTruthy();

    // Filtered down to 7 rows: only 2 pages remain
    rerender(
      <DynamicTable columns={columns} data={makeRows(7)} pageSize={5} onPageChange={onPageChange} />
    );
    expect(screen.queryByText("No data available")).toBeNull();
    expect(screen.getByText("Row 6")).toBeTruthy();
    await waitFor(() => expect(onPageChange).toHaveBeenLastCalledWith(2));
    expect(screen.getByLabelText("Page 2").getAttribute("aria-current")).toBe("page");
  });

  test("gives each table's page-size selector a unique id", () => {
    render(
      <>
        <DynamicTable columns={columns} data={makeRows(12)} pageSize={5} />
        <DynamicTable columns={columns} data={makeRows(12)} pageSize={5} />
      </>
    );
    const selects = screen.getAllByLabelText("Rows per page:");
    expect(selects).toHaveLength(2);
    expect(selects[0].id).not.toBe(selects[1].id);
  });

  test("ignores a slow response for a page the user has already left", async () => {
    const pending: Record<number, (v: { rows: Row[]; totalCount: number }) => void> = {};
    const fetchData = (page: number) =>
      new Promise<{ rows: Row[]; totalCount: number }>((resolve) => {
        pending[page] = resolve;
      });
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={5} />);

    await waitFor(() => expect(pending[1]).toBeDefined());
    await act(async () => pending[1]({ rows: [{ id: 1, name: "page one" }], totalCount: 20 }));
    fireEvent.click(screen.getByLabelText("Page 2"));
    await waitFor(() => expect(pending[2]).toBeDefined());
    fireEvent.click(screen.getByLabelText("Page 3"));
    await waitFor(() => expect(pending[3]).toBeDefined());

    // Page 3 answers first, then the slow page 2 response arrives
    await act(async () => pending[3]({ rows: [{ id: 3, name: "page three" }], totalCount: 20 }));
    await act(async () => pending[2]({ rows: [{ id: 2, name: "page two" }], totalCount: 20 }));

    expect(screen.getByText("page three")).toBeTruthy();
    expect(screen.queryByText("page two")).toBeNull();
  });

  test("does not crash when fetchData throws synchronously", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchData = () => {
      throw new Error("boom");
    };
    render(<DynamicTable columns={columns} fetchData={fetchData as never} />);
    await waitFor(() => expect(screen.getByText("No data available")).toBeTruthy());
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  test("loads rows with fetchData (server-side)", async () => {
    const fetchData = vi.fn(async (page: number, pageSize: number) => ({
      rows: [{ id: 99, name: `Server p${page} s${pageSize}` }],
      totalCount: 1,
    }));
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={10} />);
    await waitFor(() => expect(screen.getByText("Server p1 s10")).toBeTruthy());
    expect(fetchData).toHaveBeenCalledWith(1, 10);
  });
});
