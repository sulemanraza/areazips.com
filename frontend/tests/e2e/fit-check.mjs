// Smart tool height check (shared by panels.mjs and manual runs): in a tool box,
// every control is fully visible without scrolling anything, except inside the
// allowed result lists / tables. Runs in the page (pass to page.evaluate).

/** Scroll boxes that may scroll: long result lists and tables. */
export const ALLOWED_SCROLL = [
  ".tbl-wrap",
  ".center-list",
  ".county-zips-body",
  ".paste-out",
  ".share-box[data-many]",
];

/** In-page check; returns the problems found (empty = all fits). */
export function fitProblems(allowed) {
  const tool = document.querySelector("[data-tool]");
  const t = tool.getBoundingClientRect();
  const problems = [];
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    return getComputedStyle(el).visibility !== "hidden";
  };
  const isAllowed = (el) => allowed.some((sel) => el.closest(sel));
  // 1. Scroll boxes that overflow but are not allowed to.
  for (const el of tool.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (!/(auto|scroll)/.test(cs.overflowY)) continue;
    if (el.scrollHeight > el.clientHeight + 1 && visible(el) && !isAllowed(el))
      problems.push(
        `scrolls: ${describe(el)} (+${el.scrollHeight - el.clientHeight}px)`,
      );
  }
  // 2. Controls not fully inside the tool and their scroll box.
  const controls = tool.querySelectorAll(
    'button, input, select, textarea, a[href], [role="tab"], .totals dd',
  );
  for (const el of controls) {
    if (!visible(el) || isAllowed(el)) continue;
    if (
      el.closest(
        "[popover]:not(:popover-open), details:not([open]) > :not(summary)",
      )
    )
      continue;
    const r = el.getBoundingClientRect();
    if (
      r.top < t.top - 1 ||
      r.bottom > t.bottom + 1 ||
      r.left < t.left - 1 ||
      r.right > t.right + 1
    )
      problems.push(`outside tool: ${describe(el)}`);
  }
  return problems;

  function describe(el) {
    const name =
      el.getAttribute("aria-label") ||
      el.textContent?.trim().slice(0, 24) ||
      "";
    const cls =
      typeof el.className === "string" ? el.className.split(" ")[0] : "";
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${el.id ? "#" + el.id : ""} "${name}"`;
  }
}

/** Tool box numbers for the report. */
export function toolNumbers() {
  const tool = document.querySelector("[data-tool]");
  const map = tool.querySelector(".mapbox");
  return {
    tool: Math.round(tool.getBoundingClientRect().height),
    map: Math.round(map.getBoundingClientRect().height),
    compact: matchMedia("(min-width: 1024px) and (max-height: 789px)").matches,
  };
}
