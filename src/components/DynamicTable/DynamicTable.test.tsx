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
    const onError = vi.fn();
    const fetchData = () => {
      throw new Error("boom");
    };
    render(<DynamicTable columns={columns} fetchData={fetchData as never} onError={onError} />);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Failed to load data."));
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "boom" }));
  });

  test("loads rows with fetchData (server-side)", async () => {
    const fetchData = vi.fn(async (page: number, pageSize: number) => ({
      rows: [{ id: 99, name: `Server p${page} s${pageSize}` }],
      totalCount: 1,
    }));
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={10} />);
    await waitFor(() => expect(screen.getByText("Server p1 s10")).toBeTruthy());
    expect(fetchData).toHaveBeenCalledWith(1, 10, null);
  });
});


describe("server-side error recovery", () => {
  test("shows an accessible error instead of empty data and retries the same request", async () => {
    const error = new Error("offline");
    const fetchData = vi.fn()
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce({ rows: makeRows(1), totalCount: 1 });
    const onError = vi.fn();
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={5} onError={onError} />);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Failed to load data.");
    expect(alert.closest("td")?.colSpan).toBe(columns.length);
    expect(alert.closest("td")?.className).toBe("dt-error");
    expect(screen.queryByText("No data available")).toBeNull();
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("Row 1");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetchData.mock.calls).toEqual([[1, 5, null], [1, 5, null]]);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  test("removes the previous page's rows and retries the failed page", async () => {
    const fetchData = vi.fn()
      .mockResolvedValueOnce({ rows: [{ id: 1, name: "page one" }], totalCount: 20 })
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ rows: [{ id: 2, name: "page two" }], totalCount: 20 });
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={5} />);
    await screen.findByText("page one");
    fireEvent.click(screen.getByLabelText("Page 2"));
    await screen.findByRole("alert");
    expect(screen.queryByText("page one")).toBeNull();
    expect(screen.getByLabelText("Page 2").getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("page two");
    expect(fetchData.mock.calls).toEqual([[1, 5, null], [2, 5, null], [2, 5, null]]);
  });

  test("passes even a null rejection to custom error content and its retry handler", async () => {
    const fetchData = vi.fn().mockRejectedValueOnce(null)
      .mockResolvedValueOnce({ rows: [], totalCount: 0 });
    const onError = vi.fn();
    const renderError = vi.fn((_error: unknown, retry: () => void) => (
      <button onClick={retry}>Try again</button>
    ));
    render(<DynamicTable columns={columns} fetchData={fetchData} onError={onError} renderError={renderError} />);
    await screen.findByRole("alert");
    expect(renderError).toHaveBeenCalledWith(null, expect.any(Function));
    expect(onError).toHaveBeenCalledExactlyOnceWith(null);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText("No data available");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("ignores a stale rejection after a newer request succeeds", async () => {
    let rejectOld!: (error: Error) => void;
    const oldFetch = vi.fn(() => new Promise<{ rows: Row[]; totalCount: number }>((_resolve, reject) => {
      rejectOld = reject;
    }));
    const newFetch = vi.fn().mockResolvedValue({ rows: makeRows(1), totalCount: 1 });
    const onError = vi.fn();
    const { rerender } = render(<DynamicTable columns={columns} fetchData={oldFetch} onError={onError} />);
    await waitFor(() => expect(oldFetch).toHaveBeenCalledTimes(1));
    rerender(<DynamicTable columns={columns} fetchData={newFetch} onError={onError} />);
    await screen.findByText("Row 1");
    await act(async () => rejectOld(new Error("stale failure")));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Row 1")).toBeTruthy();
    expect(onError).not.toHaveBeenCalled();
  });

  test("uses the latest onError callback without restarting the pending fetch", async () => {
    let rejectRequest!: (error: Error) => void;
    const fetchData = vi.fn(() => new Promise<{ rows: Row[]; totalCount: number }>((_resolve, reject) => {
      rejectRequest = reject;
    }));
    const oldOnError = vi.fn();
    const newOnError = vi.fn();
    const { rerender } = render(<DynamicTable columns={columns} fetchData={fetchData} onError={oldOnError} />);
    await waitFor(() => expect(fetchData).toHaveBeenCalledTimes(1));
    rerender(<DynamicTable columns={columns} fetchData={fetchData} onError={newOnError} />);
    const error = new Error("offline");
    await act(async () => rejectRequest(error));
    expect(newOnError).toHaveBeenCalledExactlyOnceWith(error);
    expect(oldOnError).not.toHaveBeenCalled();
    expect(fetchData).toHaveBeenCalledTimes(1);
  });
});
