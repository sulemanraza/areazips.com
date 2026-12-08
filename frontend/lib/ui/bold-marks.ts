/**
 * Short texts with **bold** marks (hero checks): one source for the visible
 * text and for plain copies (WebApplication featureList in JSON-LD).
 */

/** "Color by **population**" → [{ text: "Color by ", bold: false }, { text: "population", bold: true }]. */
export function boldParts(s: string): { text: string; bold: boolean }[] {
  return s
    .split("**")
    .map((text, i) => ({ text, bold: i % 2 === 1 }))
    .filter((p) => p.text);
}

/** The same text without the marks. */
export function stripBold(s: string): string {
  return s.replaceAll("**", "");
}
