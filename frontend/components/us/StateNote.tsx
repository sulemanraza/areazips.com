import { Icon } from "@/components/ui/Icon";

/**
 * A state's data note on its location pages (US only), e.g. Connecticut:
 * HUD uses the 2022 planning regions, the Census land shares the old
 * counties. Comes from the county file (`note`); nothing when there is none.
 */
export function StateNote({ note }: { note: string | null }) {
  if (!note) return null;
  return (
    <p className="dnote state-note" data-state-note="">
      <Icon name="warning" size={16} />
      <span>{note}</span>
    </p>
  );
}
