import { serializeJsonLd, type JsonLdObject } from "@/lib/json-ld";

/**
 * Structured data script. The only allowed use of dangerouslySetInnerHTML
 * (see .claude/claude-security-guidance.md): content is built by lib/json-ld.ts
 * from our own data and serialized with "<" escaped.
 */
export function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
