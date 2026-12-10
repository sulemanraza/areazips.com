import { loadStates } from "@/lib/data/loaders";
import { normalizeName } from "@/lib/us/zip-input";

/** Lowercase state code for "TX", "tx" or "Texas"; null if unknown. */
export async function stateCodeFor(text: string): Promise<string | null> {
  const key = normalizeName(text);
  const states = await loadStates();
  const hit = states.find(
    (s) => s.code === key || normalizeName(s.name) === key,
  );
  return hit ? hit.code : null;
}
