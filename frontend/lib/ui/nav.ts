/** Remove trailing slashes, but keep "/" for the home page. */
function trimSlash(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

/**
 * True when a nav link points to the page being shown, so it gets
 * aria-current="page". Works with and without trailing slashes.
 * Home ("/") matches only itself; other links also match their sub-pages
 * ("/zip-codes/" is current on "/zip-codes/tx/").
 */
export function isCurrentPath(pathname: string, href: string): boolean {
  const page = trimSlash(pathname);
  const link = trimSlash(href);
  if (link === "/") return page === "/";
  return page === link || page.startsWith(`${link}/`);
}
