/**
 * Small repair of the street map's base style (OpenFreeMap). Some road-shield
 * layers compare a property that many roads do not have, e.g.
 * ["<=", ["get", "ref_length"], 6]; MapLibre then warns "Expected value to be of
 * type number, but found null" and treats the filter as false. We give a missing
 * value a number that keeps that same result, so the map looks the same and the
 * console stays clean. Pure (no MapLibre import), tested.
 */

type Json = unknown;

/** A number that makes "value <= / < limit" false (BIG) or "value >= / > limit" false (-BIG). */
const BIG = 1e9;
const LESS = new Set(["<", "<="]);
const MORE = new Set([">", ">="]);

const isGet = (x: Json): x is ["get", string] =>
  Array.isArray(x) &&
  x[0] === "get" &&
  x.length === 2 &&
  typeof x[1] === "string";

/** Expression with every numeric comparison on a bare ["get", …] made null-safe. */
export function nullSafeComparisons(expr: Json): Json {
  if (!Array.isArray(expr)) return expr;
  const [op, a, b, ...rest] = expr;
  if ((LESS.has(op) || MORE.has(op)) && isGet(a) && typeof b === "number") {
    return [op, ["coalesce", a, LESS.has(op) ? BIG : -BIG], b, ...rest];
  }
  return expr.map(nullSafeComparisons);
}

type StyleLike = { layers?: { filter?: Json }[] };

/** MapLibre transformStyle: the new style with null-safe layer filters. */
export function fixStreetStyle<S extends StyleLike>(
  _prev: unknown,
  next: S,
): S {
  return {
    ...next,
    layers: next.layers?.map((l) =>
      l.filter === undefined
        ? l
        : { ...l, filter: nullSafeComparisons(l.filter) },
    ),
  };
}
