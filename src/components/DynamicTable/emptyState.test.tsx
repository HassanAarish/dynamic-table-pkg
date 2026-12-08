// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column } from "../../types";

interface User {
  id: number;
  name: string;
}

const columns: Column<User>[] = [
  { key: "id", header: "ID" },
  { key: "name", header: "Name" },
];

const emptyCell = () => document.querySelector(".dt-empty") as HTMLTableCellElement;

afterEach(cleanup);

describe("empty state", () => {
  test('says "No data available" by default', () => {
    render(<DynamicTable columns={columns} data={[]} />);
    expect(emptyCell().textContent).toBe("No data available");
    expect(emptyCell().colSpan).toBe(2);
  });

  test("emptyMessage replaces the text", () => {
    render(<DynamicTable columns={columns} data={[]} emptyMessage="No users match these filters." />);
    expect(emptyCell().textContent).toBe("No users match these filters.");
    expect(screen.queryByText("No data available")).toBeNull();
  });

  test("emptyMessage can be any React content", () => {
    render(<DynamicTable columns={columns} data={[]} emptyMessage={<strong>Nothing here yet</strong>} />);
    expect(emptyCell().querySelector("strong")?.textContent).toBe("Nothing here yet");
  });

  test("renderEmpty renders inside the full-width empty cell, and wins over emptyMessage", () => {
    const clearFilters = vi.fn();
    render(
      <DynamicTable
        columns={columns}
        data={[]}
        emptyMessage="ignored"
        renderEmpty={() => (
          <>
            No users match these filters.{" "}
            <button type="button" onClick={clearFilters}>
              Clear filters
            </button>
          </>
        )}
      />
    );
    expect(emptyCell().colSpan).toBe(2);
    expect(emptyCell().textContent).toContain("No users match these filters.");
    expect(screen.queryByText("ignored")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(clearFilters).toHaveBeenCalledTimes(1);
  });

  test("an empty emptyMessage is respected rather than replaced by the default", () => {
    render(<DynamicTable columns={columns} data={[]} emptyMessage="" />);
    expect(emptyCell().textContent).toBe("");
  });

  test("is used when the server returns no rows, but not while loading or after an error", async () => {
    const fetchData = vi.fn().mockResolvedValue({ rows: [], totalCount: 0 });
    const { rerender } = render(
      <DynamicTable columns={columns} fetchData={fetchData} emptyMessage="No users yet" />
    );
    expect(screen.getByText("Loading...")).toBeTruthy();
    await waitFor(() => expect(emptyCell()?.textContent).toBe("No users yet"));

    const failing = vi.fn().mockRejectedValue(new Error("down"));
    rerender(<DynamicTable columns={columns} fetchData={failing} emptyMessage="No users yet" />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.queryByText("No users yet")).toBeNull();
  });

  test("isn't shown when there are rows", () => {
    render(<DynamicTable columns={columns} data={[{ id: 1, name: "Alice" }]} emptyMessage="No users yet" />);
    expect(emptyCell()).toBeNull();
  });
});
