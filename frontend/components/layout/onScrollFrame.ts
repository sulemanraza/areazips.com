import { TOOL_BOX_ATTR, type Box } from "@/lib/scroll-ui";

/**
 * Call `run` at most once per frame on scroll and resize, and once now.
 * ResizeObserver on the body catches layout changes without scrolling
 * (panels opening, results loading). Returns the cleanup.
 */
export function onScrollFrame(run: () => void): () => void {
  let id = 0;
  const queue = () => {
    if (!id)
      id = requestAnimationFrame(() => {
        id = 0;
        run();
      });
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  const ro = new ResizeObserver(queue);
  ro.observe(document.body);
  run();
  return () => {
    cancelAnimationFrame(id);
    window.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
    ro.disconnect();
  };
}

/** Screen boxes of every tool box on the page (elements with data-tool). */
export function toolBoxes(): Box[] {
  return [...document.querySelectorAll(`[${TOOL_BOX_ATTR}]`)].map((el) =>
    el.getBoundingClientRect(),
  );
}
