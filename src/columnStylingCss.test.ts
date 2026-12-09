import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

// Alignment classes have the same specificity as .dt-th / .dt-td, so they only win
// over the default text-left if they come later in the stylesheet.
describe("column alignment CSS", () => {
  const css = readFileSync(new URL("./global.css", import.meta.url), "utf8");

  test.each(["left", "center", "right"])("dt-align-%s comes after .dt-th and .dt-td", (align) => {
    const rule = css.indexOf(`.dt-align-${align} {`);
    expect(rule).toBeGreaterThan(css.indexOf(".dt-th {"));
    expect(rule).toBeGreaterThan(css.indexOf(".dt-td {"));
    expect(css.slice(rule, css.indexOf("}", rule))).toContain(`text-align: ${align}`);
  });
});
