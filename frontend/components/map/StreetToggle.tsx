import { Icon } from "@/components/ui/Icon";
import { toolOf, track } from "@/lib/analytics/track";

type Props = { on: boolean; onChange: (on: boolean) => void };

/** "Street map" on/off switch (aria-pressed) over the map (bottom right). */
export function StreetToggle({ on, onChange }: Props) {
  return (
    <div className="ov ov-br">
      <button
        type="button"
        className="btn sm"
        aria-pressed={on}
        data-street={on ? "on" : "off"}
        onClick={(e) => {
          const tool = toolOf(e.currentTarget);
          if (tool) track("street_map", { tool, on: !on });
          onChange(!on);
        }}
      >
        <Icon name="street-map" size={16} />
        Street map
      </button>
    </div>
  );
}
