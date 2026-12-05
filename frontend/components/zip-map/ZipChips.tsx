type Props = {
  zips: readonly string[];
  /** Screen reader name of the group, e.g. "Neighboring ZIP codes". */
  label: string;
  onPick: (zip: string) => void;
};

/** ZIP codes as small buttons (pick one to show it on the map). */
export function ZipChips({ zips, label, onPick }: Props) {
  return (
    <ul className="chips" aria-label={label}>
      {zips.map((zip) => (
        <li key={zip}>
          <button type="button" data-zip={zip} onClick={() => onPick(zip)}>
            {zip}
          </button>
        </li>
      ))}
    </ul>
  );
}
