import type { NameChoices } from "@/lib/search/map-search";
import { formatCount } from "@/lib/search/totals";

/** One button of a choice list: "Springfield, IL" + "13 ZIPs". */
export type ChoiceItem = { label: string; detail?: string };

type Props = {
  /** Field id: the list gets `${forId}-choices` (the field's aria-describedby may point here). */
  forId: string;
  title: string;
  items: readonly ChoiceItem[];
  /** One line under the list (e.g. "+ 24 more states – type “Springfield, ST”."). */
  more?: string | null;
  onPick: (label: string) => void;
};

/**
 * Short list of buttons under a field when the text fits several places
 * ("Did you mean") – the same in every tool (GUI audit A). A pick fills the
 * field and runs the search.
 */
export function ChoiceList({ forId, title, items, more, onPick }: Props) {
  const id = `${forId}-choices`;
  return (
    <div className="choices" id={id} role="group" aria-labelledby={`${id}-t`}>
      <p className="cap" id={`${id}-t`}>
        {title}
      </p>
      <ul>
        {items.map((c) => (
          <li key={c.label}>
            <button
              type="button"
              className="choice"
              data-choice={c.label}
              onClick={() => onPick(c.label)}
            >
              <span>{c.label}</span>
              {c.detail ? <small>{c.detail}</small> : null}
            </button>
          </li>
        ))}
      </ul>
      {more ? <p className="hint">{more}</p> : null}
    </div>
  );
}

/** "Did you mean" list items for a name in several states, largest first. */
export function nameChoiceItems(c: NameChoices): {
  items: ChoiceItem[];
  more: string | null;
} {
  return {
    items: c.choices.map((p) => ({
      label: p.label,
      detail: `${formatCount(p.zips)} ZIP${p.zips === 1 ? "" : "s"}`,
    })),
    more: c.more
      ? `Also in ${formatCount(c.more)} more state${c.more === 1 ? "" : "s"} – type “${c.name}, ST”.`
      : null,
  };
}

/** The list for a name in several states, or nothing. */
export function NameChoiceList(p: {
  forId: string;
  choices: NameChoices | null | undefined;
  onPick: (label: string) => void;
}) {
  if (!p.choices) return null;
  const { items, more } = nameChoiceItems(p.choices);
  return (
    <ChoiceList
      forId={p.forId}
      title="Did you mean"
      items={items}
      more={more}
      onPick={p.onPick}
    />
  );
}
