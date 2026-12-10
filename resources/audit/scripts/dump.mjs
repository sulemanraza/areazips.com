import { launch, BASE, country } from "./pw.mjs";
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await country(ctx);
const p = await ctx.newPage();
for (const path of process.argv.slice(2)) {
  await p.goto(BASE + path); await p.waitForTimeout(2500);
  const items = await p.evaluate(() => [...document.querySelectorAll("button,input,select,textarea,a[role=button],[role=tab],summary,[popovertarget]")].map((e) => {
    const r = e.getBoundingClientRect();
    return `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).join(".") : ""} [${[...e.attributes].filter(a => /^(aria-|data-|type|name|role|value|popovertarget)/.test(a.name)).map(a => a.name + "=" + a.value.slice(0, 30)).join(" ")}] "${(e.innerText || e.value || "").trim().slice(0, 40).replace(/\n/g, " ")}" ${r.width ? "" : "(hidden)"}`;
  }));
  console.log("=== " + path + " (" + items.length + ")"); console.log(items.join("\n"));
}
await b.close();
