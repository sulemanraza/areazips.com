import { HelpTip } from "@/components/ui/HelpTip";

/**
 * Helper text with its compact form: the full text normally; when the panel
 * is short of space (data-fit "help", styles/tool-layout/help-smart.css) a
 * short label with a "?" tip (the full text) right next to it.
 */
export function HelpLine({
  text,
  label,
  short = label,
  id,
  className = "hint",
}: {
  text: string;
  /** Name of the "?" button, e.g. "About this tool". */
  label: string;
  /** The short line shown when space is short (default: the label). */
  short?: string;
  id?: string;
  /** The paragraph's class: "hint" (default), "panel-foot", "note-box …". */
  className?: string;
}) {
  return (
    <p className={className} id={id}>
      <span className="help-full">{text}</span>
      <span className="help-short">{short}</span>
      <HelpTip label={label}>{text}</HelpTip>
    </p>
  );
}
