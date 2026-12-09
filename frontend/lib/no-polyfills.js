// Empty on purpose: replaces Next.js' built-in polyfill module
// (next/dist/build/polyfills/polyfill-module.js) via turbopack.resolveAlias in
// next.config.ts. Next always bundles it, whatever the browserslist; it only
// adds features every browser in our "browserslist" (package.json: Chrome /
// Edge / Firefox >= 111, Safari / iOS >= 16.4) already has: String
// trimStart / trimEnd, Symbol description, Array flat / flatMap / at,
// Promise finally, Object fromEntries / hasOwn, and URL.canParse (Safari 17,
// but used nowhere in our bundles). Lighthouse "Legacy JavaScript".
