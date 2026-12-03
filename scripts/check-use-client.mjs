// Fails the build if a JavaScript entry file doesn't start with the "use client" directive.
// Without it, importing the package into a React Server Component (for example a
// Next.js App Router page) crashes, because the components use hooks. See #11.
import { readFileSync } from "node:fs";

const files = ["dist/index.mjs", "dist/index.cjs"];
const directive = /^(['"])use client\1;?/;

const missing = files.filter((file) => !directive.test(readFileSync(file, "utf8")));

if (missing.length > 0) {
  console.error(`✗ Missing "use client" at the top of: ${missing.join(", ")}`);
  process.exit(1);
}
console.log(`✓ "use client" found at the top of ${files.join(" and ")}`);
