/**
 * Change the address bar (query / hash) without a new history entry. Keeps the
 * current history state: Next.js keeps its router data there, and replacing it
 * with null breaks the next link click (soft navigation).
 */
export function replaceUrl(url: string): void {
  window.history.replaceState(window.history.state, "", url);
}
