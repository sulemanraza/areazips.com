import { TOOL_BOX_ATTR, type Box } from "@/lib/ui/scroll-ui";

/** A page-chrome callback; gets the tool boxes measured once for this frame. */
type FrameRun = (tools: readonly Box[]) => void;

const runs = new Set<FrameRun>();
let frame = 0;
let stopListening: (() => void) | null = null;

/** Screen boxes of every tool box on the page (elements with data-tool). */
function toolBoxes(): Box[] {
  return [...document.querySelectorAll(`[${TOOL_BOX_ATTR}]`)].map((el) =>
    el.getBoundingClientRect(),
  );
}

function runAll() {
  frame = 0;
  const tools = toolBoxes();
  for (const run of runs) run(tools);
}

function queue() {
  if (!frame) frame = requestAnimationFrame(runAll);
}

function listen(): () => void {
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  // Layout changes without scrolling (panels, results loading).
  const ro = new ResizeObserver(queue);
  ro.observe(document.body);
  return () => {
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
    ro.disconnect();
  };
}

/**
 * Call `run` at most once per frame on scroll, resize and layout changes, and
 * once now. All page-chrome parts (smart header, back to top) share one set of
 * listeners and one tool-box measurement per frame. Returns the cleanup.
 */
export function onScrollFrame(run: FrameRun): () => void {
  runs.add(run);
  stopListening ??= listen();
  run(toolBoxes());
  return () => {
    runs.delete(run);
    if (!runs.size) {
      stopListening?.();
      stopListening = null;
    }
  };
}

/** Run every page-chrome callback on the next frame (e.g. after a focus change). */
export function queueScrollFrame() {
  queue();
}
