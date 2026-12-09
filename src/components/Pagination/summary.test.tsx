// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DynamicTable } from "../DynamicTable/DynamicTable";
import { Pagination } from "./Pagination";
import type { Column } from "../../types";

interface Row {
  id: number;
  name: string;
}

const columns: Column<Row>[] = [{ key: "name", header: "Name" }];
const rows = (n: number, start = 1): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: start + i, name: `Row ${start + i}` }));

const summary = () => document.querySelector(".dt-pagination-summary");

afterEach(cleanup);

describe("pagination summary on DynamicTable", () => {
  test("isn't shown by default", () => {
    render(<DynamicTable columns={columns} data={rows(30)} />);
    expect(summary()).toBeNull();
  });

  test("client-side: counts the current page, including the last partial page", () => {
    render(<DynamicTable columns={columns} data={rows(23)} pageSize={10} showSummary />);
    expect(summary()?.textContent).toBe("Showing 1–10 of 23");

    fireEvent.click(screen.getByLabelText("Page 3"));
    expect(summary()?.textContent).toBe("Showing 21–23 of 23");

    fireEvent.change(screen.getByLabelText("Rows per page:"), { target: { value: "20" } });
    expect(summary()?.textContent).toBe("Showing 1–20 of 23");
  });

  test("is announced politely to screen readers", () => {
    render(<DynamicTable columns={columns} data={rows(23)} showSummary />);
    expect(screen.getByRole("status").textContent).toBe("Showing 1–10 of 23");
    expect(summary()?.getAttribute("aria-live")).toBe("polite");
  });

  test("with no rows it says 0 of 0, and the bar shows even without page buttons", () => {
    render(<DynamicTable columns={columns} data={[]} showSummary showPageSizeSelector={false} />);
    expect(summary()?.textContent).toBe("Showing 0 of 0");
  });

  test("server-side: uses fetchData's totalCount, and is hidden until the first page loads", async () => {
    let resolve: (result: { rows: Row[]; totalCount: number }) => void = () => {};
    const fetchData = vi.fn(
      (page: number, size: number) =>
        new Promise<{ rows: Row[]; totalCount: number }>((r) => {
          resolve = r;
          void page;
          void size;
        })
    );
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={25} showSummary />);
    await waitFor(() => expect(fetchData).toHaveBeenCalledTimes(1));
    expect(summary()).toBeNull(); // not "Showing 0 of 0" while the total is unknown

    resolve({ rows: rows(25), totalCount: 312 });
    await waitFor(() => expect(summary()?.textContent).toBe("Showing 1–25 of 312"));

    fireEvent.click(screen.getByLabelText("Page 13"));
    await waitFor(() => expect(fetchData).toHaveBeenCalledTimes(2));
    resolve({ rows: rows(12, 301), totalCount: 312 });
    await waitFor(() => expect(summary()?.textContent).toBe("Showing 301–312 of 312"));
  });

  test("server-side: hidden while an error is shown", async () => {
    const fetchData = vi.fn().mockResolvedValueOnce({ rows: rows(10), totalCount: 40 }).mockRejectedValueOnce(new Error("down"));
    render(<DynamicTable columns={columns} fetchData={fetchData} pageSize={10} showSummary />);
    await waitFor(() => expect(summary()?.textContent).toBe("Showing 1–10 of 40"));

    fireEvent.click(screen.getByLabelText("Page 2"));
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(summary()).toBeNull();
  });

  test("controlled, already-paged data: uses page, pageSize and totalCount", () => {
    render(<DynamicTable columns={columns} data={rows(25, 51)} totalCount={312} page={3} pageSize={25} showSummary />);
    expect(summary()?.textContent).toBe("Showing 51–75 of 312");
  });

  test("renderSummary sets custom wording and shows the summary on its own", () => {
    render(
      <DynamicTable
        columns={columns}
        data={rows(23)}
        pageSize={10}
        renderSummary={({ from, to, total, page }) => `Filas ${from}-${to} de ${total} (página ${page})`}
      />
    );
    expect(summary()?.textContent).toBe("Filas 1-10 de 23 (página 1)");
  });
});

describe("pagination summary on Pagination", () => {
  const props = { currentPage: 2, totalPages: 4, pageSize: 10, onPageChange: () => {} };

  test("needs totalCount", () => {
    const { rerender } = render(<Pagination {...props} showSummary />);
    expect(summary()).toBeNull();

    rerender(<Pagination {...props} showSummary totalCount={35} />);
    expect(summary()?.textContent).toBe("Showing 11–20 of 35");
  });

  test("keeps the bar for the summary alone, with a single page", () => {
    render(<Pagination {...props} currentPage={1} totalPages={1} totalCount={4} showSummary />);
    expect(screen.getByRole("navigation")).toBeTruthy();
    expect(summary()?.textContent).toBe("Showing 1–4 of 4");
  });
});
