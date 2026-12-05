"use client";

import { formatCount, formatDistance } from "@/lib/search/totals";

import { useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Unit } from "@/lib/search/geo";
import type { ZipHit } from "@/lib/search/inclusion";

export type MapTooltipHandle = {
  show: (hit: ZipHit, clientX: number, clientY: number) => void;
  hide: () => void;
};

type Props = {
  ref: Ref<MapTooltipHandle>;
  unit: Unit;
  excluded: ReadonlySet<string>;
};

const OFFSET_PX = 14;
const TIP_WIDTH_PX = 210;

/** Hover card on the map (desktop). Position is set on the element directly so the map does not re-render. */
export function MapTooltip({ ref, unit, excluded }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [hit, setHit] = useState<ZipHit | null>(null);

  useImperativeHandle(ref, () => ({
    show(h, clientX, clientY) {
      const el = box.current;
      const parent = el?.parentElement?.getBoundingClientRect();
      if (!el || !parent) return;
      let x = clientX - parent.left + OFFSET_PX;
      if (x + TIP_WIDTH_PX > parent.width) x -= TIP_WIDTH_PX + 2 * OFFSET_PX;
      el.style.transform = `translate(${Math.max(0, x)}px, ${clientY - parent.top + OFFSET_PX}px)`;
      setHit(h);
    },
    hide: () => setHit(null),
  }));

  return (
    <div ref={box} className="tip" hidden={!hit} aria-hidden="true">
      {hit ? (
        <TipText hit={hit} unit={unit} off={excluded.has(hit.zip.zip)} />
      ) : null}
    </div>
  );
}

function TipText({
  hit,
  unit,
  off,
}: {
  hit: ZipHit;
  unit: Unit;
  off: boolean;
}) {
  const z = hit.zip;
  return (
    <>
      <b>{z.zip}</b> · {z.city}, {z.state}
      <br />
      {z.type === "po"
        ? "PO Box / unique ZIP (point only)"
        : z.pop === null
          ? "No population estimate"
          : `Pop. est. ${formatCount(z.pop)}`}
      <br />
      {formatDistance(hit.miles, unit)} {unit} from center
      {off ? " · excluded" : ""}
    </>
  );
}
