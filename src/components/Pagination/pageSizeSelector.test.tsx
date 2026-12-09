// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DynamicTable } from "../DynamicTable/DynamicTable";
import { Pagination } from "./Pagination";
import type { Column } from "../../types";

interface Row {
  id: number;
  name: string;
}

const columns: Column<Row>[] = [{ key: "name", header: "Name" }];
const rows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));
const selector = () => screen.queryByLabelText("Rows per page:");

afterEach(cleanup);

describe("showPageSizeSelector on DynamicTable", () => {
  test("the selector is shown by default", () => {
    render(<DynamicTable columns={columns} data={rows(30)} />);
    expect(selector()).toBeTruthy();
  });

  test("false hides it and keeps the page buttons", () => {
    render(<DynamicTable columns={columns} data={rows(30)} showPageSizeSelector={false} />);
    expect(selector()).toBeNull();
    expect(screen.getByLabelText("Page 2")).toBeTruthy();
  });

  test("an empty pageSizeOptions still hides it, as before", () => {
    render(<DynamicTable columns={columns} data={rows(30)} pageSizeOptions={[]} />);
    expect(selector()).toBeNull();
    expect(screen.getByLabelText("Page 2")).toBeTruthy();
  });

  test("with a single page and no selector, the pagination bar isn't shown at all", () => {
    render(<DynamicTable columns={columns} data={rows(3)} showPageSizeSelector={false} />);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  test("with a single page, the bar stays while the selector is shown, so the size can be changed back", () => {
    render(<DynamicTable columns={columns} data={rows(3)} />);
    expect(screen.getByRole("navigation")).toBeTruthy();
    expect(selector()).toBeTruthy();
  });
});

describe("showPageSizeSelector on Pagination", () => {
  const props = { currentPage: 1, totalPages: 5, onPageChange: () => {}, pageSize: 10, pageSizeOptions: [10, 20] };

  test("the selector is shown by default when onPageSizeChange and pageSizeOptions are set", () => {
    render(<Pagination {...props} onPageSizeChange={vi.fn()} />);
    expect(selector()).toBeTruthy();
  });

  test("false hides it", () => {
    render(<Pagination {...props} onPageSizeChange={vi.fn()} showPageSizeSelector={false} />);
    expect(selector()).toBeNull();
    expect(screen.getByLabelText("Page 5")).toBeTruthy();
  });

  test("true doesn't show it without onPageSizeChange", () => {
    render(<Pagination {...props} showPageSizeSelector />);
    expect(selector()).toBeNull();
  });

  test("with one page and the selector hidden, nothing is rendered", () => {
    const { container } = render(
      <Pagination {...props} totalPages={1} onPageSizeChange={vi.fn()} showPageSizeSelector={false} />
    );
    expect(container.innerHTML).toBe("");
  });
});
