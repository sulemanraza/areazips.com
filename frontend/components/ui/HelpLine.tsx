import { HelpTip } from "@/components/ui/HelpTip";

/**
 * Helper text with its compact form: the full text normally, only a "?" tip
 * in compact mode (short screens, see .help-full in styles/tool-layout/help-smart.css).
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
      <HelpTip label={label}>{text}</HelpTip>
    </p>
  );
}
