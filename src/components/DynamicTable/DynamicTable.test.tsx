// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
