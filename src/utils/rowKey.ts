import type { Key } from "react";

/**
 * The React key for a row: `getRowKey(row, index)` if given, otherwise the row's
 * `rowKey` field ("id" by default), otherwise the row's index on the page.
 *
 * Field values that aren't strings or numbers, such as a MongoDB ObjectId, are
 * converted with String(), which gives their id text.
 */
export function getKeyForRow<T>(
  row: T,
  index: number,
  rowKey?: string,
  getRowKey?: (row: T, index: number) => Key,
): Key {
  if (getRowKey) return getRowKey(row, index);
  const value = (row as Record<string, unknown> | null | undefined)?.[rowKey ?? "id"];
  if (typeof value === "string" || typeof value === "number" || typeof value === "bigint") return value;
  if (value != null) return String(value);
  return index;
}
