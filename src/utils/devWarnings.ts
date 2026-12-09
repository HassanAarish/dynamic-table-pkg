import { isValidElement } from "react";
import type { SortState } from "../types";

const PREFIX = "[dynamic-table-pkg]";

/**
 * Whether the app runs in development. Bundlers replace `process.env.NODE_ENV` in the
 * app's build, so production builds skip the checks entirely. Without a bundler,
 * `process` may not exist: then stay quiet.
 */
export function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/** A short description of a value for a warning, e.g. `"name"`, `a React element` or `an array`. */
function describe(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "an array";
  if (isValidElement(value)) return "a React element";
  if (typeof value === "string") return JSON.stringify(value.length > 30 ? `${value.slice(0, 30)}…` : value);
  if (typeof value === "object") return "an object";
  return `${typeof value} ${String(value)}`;
}

/** A row the table can read fields from: any object except an array or React element. */
function isRowObject(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value) && !isValidElement(value);
}

interface CheckedProps {
  columns: unknown;
  data: unknown;
  fetchData: unknown;
  defaultSort?: SortState;
  sort?: SortState | null;
}

/** Problems with the props that would otherwise fail silently, as warning messages. */
export function findPropProblems({ columns, data, fetchData, defaultSort, sort }: CheckedProps): string[] {
  const problems: string[] = [];
  const sortableKeys = new Set<string>();

  if (!Array.isArray(columns)) {
    problems.push(`${PREFIX} \`columns\` should be an array of column objects, but received ${describe(columns)}.`);
  } else {
    const seen = new Set<string>();
    columns.forEach((column: unknown, index) => {
      if (!isRowObject(column)) {
        problems.push(
          `${PREFIX} Column ${index} should be an object like { key: "name", header: "Name" }, but received ${describe(column)}.`
        );
        return;
      }
      const { key, header, sortable } = column as { key?: unknown; header?: unknown; sortable?: unknown };
      if (typeof key !== "string" || key === "") {
        problems.push(`${PREFIX} Column ${index} has no \`key\`. Each column needs a unique key, such as the row field it shows.`);
      } else {
        if (seen.has(key)) {
          problems.push(`${PREFIX} Two columns have the key "${key}". Column keys must be unique.`);
        }
        seen.add(key);
        if (sortable) sortableKeys.add(key);
      }
      if (header === undefined) {
        problems.push(`${PREFIX} Column ${index}${typeof key === "string" && key ? ` ("${key}")` : ""} has no \`header\`.`);
      }
    });
  }

  if (data !== undefined && fetchData) {
    problems.push(`${PREFIX} Both \`data\` and \`fetchData\` were passed. Use \`data\` for rows you already have, or \`fetchData\` to load them.`);
  } else if (data === undefined && !fetchData) {
    problems.push(`${PREFIX} Neither \`data\` nor \`fetchData\` was passed, so the table has no rows.`);
  }

  if (data !== undefined) {
    if (!Array.isArray(data)) {
      problems.push(`${PREFIX} \`data\` should be an array of row objects, but received ${describe(data)}.`);
    } else {
      const index = data.findIndex((row) => !isRowObject(row));
      if (index !== -1) {
        problems.push(
          `${PREFIX} Row ${index} of \`data\` should be an object like { id: 1, name: "Alice" }, but received ${describe(data[index])}.`
        );
      }
    }
  }

  if (Array.isArray(columns)) {
    for (const [name, value] of [["defaultSort", defaultSort], ["sort", sort]] as const) {
      if (value && !sortableKeys.has(value.key)) {
        problems.push(
          `${PREFIX} \`${name}\` uses the key "${value.key}", which isn't a column with \`sortable: true\`.`
        );
      }
    }
  }

  return problems;
}
