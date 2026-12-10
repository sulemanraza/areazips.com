import type { NameChoices } from "@/lib/search/map-search";
import { plural } from "@/lib/search/totals";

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
  const id = choicesId(forId);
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

/** Id of the choice list under the field `forId`. */
export const choicesId = (forId: string) => `${forId}-choices`;

/** A field's aria-describedby from its error / hint / choice-list ids (unset when none). */
export function describedBy(...ids: (string | null | false)[]) {
  return ids.filter(Boolean).join(" ") || undefined;
}

/** The "Did you mean" list for a name in several states, largest first. */
export function nameChoiceList(c: NameChoices): {
  title: string;
  items: ChoiceItem[];
  more: string | null;
} {
  return {
    title: "Did you mean",
    items: c.choices.map((p) => ({
      label: p.label,
      detail: plural(p.zips, "ZIP"),
    })),
    more: c.more
      ? `Also in ${plural(c.more, "more state")} – type “${c.name}, ST”.`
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
  return (
    <ChoiceList
      forId={p.forId}
      {...nameChoiceList(p.choices)}
      onPick={p.onPick}
    />
  );
}
