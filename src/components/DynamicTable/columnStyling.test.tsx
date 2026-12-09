// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column } from "../../types";

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
}

const products: Product[] = [
  { id: 1, name: "Desk", price: 250, stock: 0 },
  { id: 2, name: "Chair", price: 120, stock: 8 },
];

const header = (name: string) => screen.getByRole("columnheader", { name: new RegExp(name) });
/** The body cells of the column at `index`, top to bottom. */
const cellsOf = (index: number) =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[index]);

afterEach(cleanup);

describe("column styling", () => {
  test("align adds an alignment class to the header and every cell, without a custom render", () => {
    const columns: Column<Product>[] = [
      { key: "name", header: "Name" },
      { key: "price", header: "Price", align: "right" },
      { key: "stock", header: "Stock", align: "center" },
    ];
    render(<DynamicTable columns={columns} data={products} />);

    expect(header("Name").className).toBe("dt-th");
    expect(header("Price").className).toBe("dt-th dt-align-right");
    expect(header("Stock").className).toBe("dt-th dt-align-center");
    expect(cellsOf(1).map((cell) => cell.className)).toEqual(["dt-td dt-align-right", "dt-td dt-align-right"]);
    expect(cellsOf(1)[0].textContent).toBe("250");
  });

  test("align also applies to a sortable header, which holds the sort button", () => {
    render(<DynamicTable columns={[{ key: "price", header: "Price", align: "right", sortable: true }]} data={products} />);
    expect(header("Price").className).toBe("dt-th dt-align-right");
    expect(within(header("Price")).getByRole("button")).toBeTruthy();
  });

  test("classes come after the defaults: className on both, headerClassName and cellClassName on one", () => {
    const columns: Column<Product>[] = [
      { key: "name", header: "Name", align: "left", className: "w-name", headerClassName: "uppercase", cellClassName: "font-bold" },
    ];
    render(<DynamicTable columns={columns} data={products} />);

    expect(header("Name").className).toBe("dt-th dt-align-left w-name uppercase");
    expect(cellsOf(0)[0].className).toBe("dt-td dt-align-left w-name font-bold");
  });

  test("cellClassName can depend on the row", () => {
    const columns: Column<Product>[] = [
      { key: "stock", header: "Stock", cellClassName: (product, index) => (product.stock === 0 ? `out-of-stock row-${index}` : undefined) },
    ];
    render(<DynamicTable columns={columns} data={products} />);
    expect(cellsOf(0).map((cell) => cell.className)).toEqual(["dt-td out-of-stock row-0", "dt-td"]);
  });

  test("width sets the header cell's width, in pixels for numbers", () => {
    const columns: Column<Product>[] = [
      { key: "name", header: "Name", width: "40%" },
      { key: "price", header: "Price", width: 120 },
      { key: "stock", header: "Stock" },
    ];
    render(<DynamicTable columns={columns} data={products} />);
    expect(header("Name").style.width).toBe("40%");
    expect(header("Price").style.width).toBe("120px");
    expect(header("Stock").getAttribute("style")).toBeNull();
  });

  test("loading, empty and error rows aren't affected", () => {
    const columns: Column<Product>[] = [{ key: "name", header: "Name", cellClassName: "font-bold", align: "right" }];
    render(<DynamicTable columns={columns} data={[]} />);
    expect(screen.getByText("No data available").className).toBe("dt-empty");
  });
});
