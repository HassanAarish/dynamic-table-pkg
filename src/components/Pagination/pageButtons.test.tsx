// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { Pagination } from "./Pagination";

afterEach(cleanup);

const buttons = () =>
  within(screen.getByRole("navigation"))
    .getAllByRole("listitem")
    .slice(1, -1) // without Previous and Next
    .map((li) => li.textContent);

describe("Pagination page buttons (issue #31)", () => {
  test("on page 1 of 13, pages 2 to 5 can be reached in one click", () => {
    render(<Pagination currentPage={1} totalPages={13} onPageChange={() => {}} />);
    expect(buttons()).toEqual(["1", "2", "3", "4", "5", "...", "13"]);
    expect(screen.getByLabelText("Page 3")).toBeTruthy();
  });

  test("the bar keeps its length on every page", () => {
    const lengths = new Set<number>();
    for (let page = 1; page <= 13; page++) {
      const { unmount } = render(<Pagination currentPage={page} totalPages={13} onPageChange={() => {}} />);
      lengths.add(buttons().length);
      unmount();
    }
    expect([...lengths]).toEqual([7]);
  });
});
