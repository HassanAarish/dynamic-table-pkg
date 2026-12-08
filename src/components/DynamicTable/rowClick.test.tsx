// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { DynamicTable } from "./DynamicTable";
import type { Column } from "../../types";

interface User {
  id: number;
  name: string;
}

const users: User[] = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const columns: Column<User>[] = [
  { key: "name", header: "Name" },
  {
    key: "actions",
    header: "Actions",
    render: (user) => (
      <>
        <a href={`#/users/${user.id}`}>Profile of {user.name}</a>
        <button type="button">Delete {user.name}</button>
        <input aria-label={`Note for ${user.name}`} />
        <span role="button" tabIndex={0}>Menu for {user.name}</span>
      </>
    ),
  },
];

/** The body row containing `text`. */
const row = (text: string) => screen.getByText(text).closest("tr") as HTMLTableRowElement;

afterEach(() => {
  cleanup();
  window.getSelection()?.removeAllRanges();
});

describe("clickable rows", () => {
  test("clicking a row calls onRowClick with that row and its index", () => {
    const onRowClick = vi.fn();
    render(<DynamicTable columns={columns} data={users} onRowClick={onRowClick} />);

    fireEvent.click(screen.getByText("Bob"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0][0]).toEqual(users[1]);
    expect(onRowClick.mock.calls[0][1]).toBe(1);
    expect(onRowClick.mock.calls[0][2].type).toBe("click");
  });

  test("Enter or Space on a focused row calls onRowClick", () => {
    const onRowClick = vi.fn();
    render(<DynamicTable columns={columns} data={users} onRowClick={onRowClick} />);
    const alice = row("Alice");
    expect(alice.tabIndex).toBe(0);

    alice.focus();
    expect(document.activeElement).toBe(alice);
    fireEvent.keyDown(alice, { key: "Enter" });
    fireEvent.keyDown(alice, { key: " " });
    fireEvent.keyDown(alice, { key: "a" });
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick.mock.calls.map((call) => call[0])).toEqual([users[0], users[0]]);
  });

  test("Space doesn't scroll the page", () => {
    render(<DynamicTable columns={columns} data={users} onRowClick={() => {}} />);
    const notCancelled = fireEvent.keyDown(row("Alice"), { key: " " });
    expect(notCancelled).toBe(false);
  });

  test("links, buttons, inputs and custom controls inside a row don't trigger it", () => {
    const onRowClick = vi.fn();
    render(<DynamicTable columns={columns} data={users} onRowClick={onRowClick} />);

    fireEvent.click(screen.getByText("Profile of Alice"));
    fireEvent.click(screen.getByText("Delete Alice"));
    fireEvent.click(screen.getByLabelText("Note for Alice"));
    fireEvent.click(screen.getByText("Menu for Alice"));
    fireEvent.keyDown(screen.getByLabelText("Note for Alice"), { key: "Enter" });
    fireEvent.keyDown(screen.getByText("Delete Alice"), { key: " " });
    expect(onRowClick).not.toHaveBeenCalled();
  });

  test("selecting text in a row doesn't trigger it", () => {
    const onRowClick = vi.fn();
    render(<DynamicTable columns={columns} data={users} onRowClick={onRowClick} />);
    const cell = screen.getByText("Alice");
    window.getSelection()!.selectAllChildren(cell);

    fireEvent.click(cell);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  test("clickable rows get .dt-tr-clickable; others aren't focusable", () => {
    const { rerender } = render(<DynamicTable columns={columns} data={users} />);
    expect(row("Alice").className).toBe("dt-tr");
    expect(row("Alice").hasAttribute("tabindex")).toBe(false);

    rerender(<DynamicTable columns={columns} data={users} onRowClick={() => {}} />);
    expect(row("Alice").className).toBe("dt-tr dt-tr-clickable");
  });

  test("the empty and loading rows aren't clickable", () => {
    const onRowClick = vi.fn();
    const { rerender } = render(<DynamicTable columns={columns} data={[]} onRowClick={onRowClick} />);
    fireEvent.click(screen.getByText("No data available"));

    rerender(<DynamicTable columns={columns} data={users} loading onRowClick={onRowClick} />);
    fireEvent.click(screen.getByText("Loading..."));
    expect(onRowClick).not.toHaveBeenCalled();
    expect(document.querySelector(".dt-tr-clickable")).toBeNull();
  });
});

describe("row classes and props", () => {
  test("rowClassName can be a string or a function of the row", () => {
    const { rerender } = render(<DynamicTable columns={columns} data={users} rowClassName="striped" />);
    expect(row("Alice").className).toBe("dt-tr striped");

    rerender(
      <DynamicTable
        columns={columns}
        data={users}
        rowClassName={(user, index) => (user.name === "Bob" ? `selected row-${index}` : undefined)}
      />
    );
    expect(row("Alice").className).toBe("dt-tr");
    expect(row("Bob").className).toBe("dt-tr selected row-1");
  });

  test("getRowProps adds attributes, and its className and handlers are combined with the table's", () => {
    const onRowClick = vi.fn();
    const ownClick = vi.fn();
    render(
      <DynamicTable
        columns={columns}
        data={users}
        onRowClick={onRowClick}
        rowClassName="striped"
        getRowProps={(user) => ({
          "aria-selected": user.id === 2,
          className: "custom",
          onClick: ownClick,
          ...({ "data-user-id": user.id } as object),
        })}
      />
    );
    const bob = row("Bob");
    expect(bob.getAttribute("data-user-id")).toBe("2");
    expect(bob.getAttribute("aria-selected")).toBe("true");
    expect(bob.className).toBe("dt-tr dt-tr-clickable striped custom");

    fireEvent.click(within(bob).getByText("Bob"));
    expect(ownClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  test("getRowProps can stop the row click with preventDefault, or change tabIndex", () => {
    const onRowClick = vi.fn();
    render(
      <DynamicTable
        columns={columns}
        data={users}
        onRowClick={onRowClick}
        getRowProps={(user) => ({
          tabIndex: -1,
          onClick: (event) => user.id === 1 && event.preventDefault(),
        })}
      />
    );
    expect(row("Alice").tabIndex).toBe(-1);

    fireEvent.click(screen.getByText("Alice"));
    fireEvent.click(screen.getByText("Bob"));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0][0]).toEqual(users[1]);
  });

  test("getRowProps works without onRowClick", () => {
    render(<DynamicTable columns={columns} data={users} getRowProps={() => ({ title: "A user" })} />);
    expect(row("Alice").title).toBe("A user");
    expect(row("Alice").className).toBe("dt-tr");
  });
});
