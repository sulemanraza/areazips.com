import { HelpTip } from "@/components/ui/HelpTip";

/**
 * Helper text with its compact form: the full text normally; when the panel
 * is short of space (data-fit "help", styles/tool-layout/help-smart.css) a
 * short label with a "?" tip next to it.
 * `foot`: the panel's last line (.panel-foot); otherwise a hint (.hint).
 */
export function HelpLine({
  text,
  label,
  foot = false,
  id,
  className = "",
}: {
  text: string;
  /** Name of the "?" button, e.g. "About this tool". */
  label: string;
  foot?: boolean;
  id?: string;
  /** Extra class, e.g. "map-hint". */
  className?: string;
}) {
  return (
    <p
      className={`${foot ? "panel-foot" : "hint"} ${className}`.trim()}
      id={id}
    >
      <span className="help-full">{text}</span>
      {/* Compact: a short label with its "?" right next to it. */}
      <span className="help-short">{label}</span>
      <HelpTip label={label}>{text}</HelpTip>
    </p>
  );
}
