/** Elements that handle their own clicks and keys, so the row click must leave them alone. */
const INTERACTIVE =
  'a[href], button, input, select, textarea, label, summary, [contenteditable=""], [contenteditable="true"], [tabindex], [role="button"], [role="link"], [role="checkbox"], [role="menuitem"], [role="switch"], [role="tab"]';

/** Whether `target` is, or is inside, an interactive element within `row` (not the row itself). */
export function isInsideInteractive(target: EventTarget | null, row: HTMLElement): boolean {
  if (!(target instanceof Element)) return false;
  const interactive = target.closest(INTERACTIVE);
  return interactive !== null && interactive !== row && row.contains(interactive);
}

/** Whether the user has selected text in the page, e.g. by dragging across a cell to copy it. */
export function hasTextSelection(): boolean {
  return typeof window !== "undefined" && (window.getSelection?.()?.toString().length ?? 0) > 0;
}
