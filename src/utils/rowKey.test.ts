import { describe, expect, test } from "vitest";
import { getKeyForRow } from "./rowKey";

describe("getKeyForRow", () => {
  test("uses the row's id by default", () => {
    expect(getKeyForRow({ id: 7 }, 0)).toBe(7);
    expect(getKeyForRow({ id: "a" }, 0)).toBe("a");
  });

  test("uses the field named by rowKey", () => {
    expect(getKeyForRow({ _id: "665f1c", id: 1 }, 0, "_id")).toBe("665f1c");
  });

  test("getRowKey takes priority over rowKey and id", () => {
    const row = { id: 1, _id: "x", email: "a@example.com" };
    expect(getKeyForRow(row, 0, "_id", (r) => r.email)).toBe("a@example.com");
  });

  test("passes the row's index to getRowKey", () => {
    expect(getKeyForRow({ name: "a" }, 3, undefined, (row, index) => `${row.name}-${index}`)).toBe("a-3");
  });

  test("converts id objects, such as a MongoDB ObjectId, to their text", () => {
    const objectId = { toString: () => "665f1c2ab1e4d3a1b2c3d4e5" };
    expect(getKeyForRow({ _id: objectId }, 0, "_id")).toBe("665f1c2ab1e4d3a1b2c3d4e5");
  });

  test("keeps 0 and empty-string keys", () => {
    expect(getKeyForRow({ id: 0 }, 5)).toBe(0);
    expect(getKeyForRow({ id: "" }, 5)).toBe("");
  });

  test("falls back to the index when the field is missing or empty", () => {
    expect(getKeyForRow({ name: "a" }, 2)).toBe(2);
    expect(getKeyForRow({ _id: null }, 4, "_id")).toBe(4);
    expect(getKeyForRow(null, 1)).toBe(1);
  });
});
