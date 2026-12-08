import type { ReactNode } from "react";
import { BoldText } from "@/components/ui/BoldText";
import { Icon } from "@/components/ui/Icon";

/**
 * The hero's check list. A text item may carry **bold** marks (BoldText);
 * an item that needs a link is passed as JSX.
 */
export function HeroChecks({ items }: { items: readonly ReactNode[] }) {
  return (
    <ul className="checks">
      {items.map((c, i) => (
        <li key={i}>
          <Icon name="check" size={17} />
          <span>{typeof c === "string" ? <BoldText text={c} /> : c}</span>
        </li>
      ))}
    </ul>
  );
}
