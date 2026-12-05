import { Icon } from "@/components/ui/Icon";

const ZOOM_STEP = 1.4;

type Props = {
  /** "Move center" button (radius tool only); null hides it. */
  pick: { on: boolean; onMode: (on: boolean) => void } | null;
  /** Zoom factor: below 1 zooms in. */
  onZoom: (factor: number) => void;
  onFit: () => void;
  /** Name of the fit button, e.g. "Fit map to results". */
  fitLabel: string;
  /** Full screen state; the button is hidden where the browser has no Fullscreen API. */
  fullscreen: { supported: boolean; on: boolean; toggle: () => void };
};

/** Zoom in / out, fit, "move center" and full screen buttons over the map (same for both maps). */
export function MapControls({
  pick,
  onZoom,
  onFit,
  fitLabel,
  fullscreen,
}: Props) {
  const zoomButtons = [
    { label: "Zoom in", icon: "zoom-in", onClick: () => onZoom(1 / ZOOM_STEP) },
    { label: "Zoom out", icon: "zoom-out", onClick: () => onZoom(ZOOM_STEP) },
    { label: fitLabel, icon: "fit", onClick: onFit },
  ] as const;
  return (
    <div className="ov ov-tl">
      {zoomButtons.map((b) => (
        <button
          key={b.icon}
          type="button"
          className="btn zbtn"
          aria-label={b.label}
          onClick={b.onClick}
        >
          <Icon name={b.icon} size={16} />
        </button>
      ))}
      {pick ? (
        <button
          type="button"
          className="btn zbtn"
          aria-pressed={pick.on}
          aria-label="Move center: click the map"
          onClick={() => pick.onMode(!pick.on)}
        >
          <Icon name="crosshair" size={16} />
        </button>
      ) : null}
      {fullscreen.supported ? (
        <button
          type="button"
          className="btn zbtn"
          aria-pressed={fullscreen.on}
          aria-label={fullscreen.on ? "Exit full screen" : "Full screen"}
          data-fullscreen={fullscreen.on ? "on" : "off"}
          onClick={fullscreen.toggle}
        >
          <Icon
            name={fullscreen.on ? "fullscreen-exit" : "fullscreen"}
            size={16}
          />
        </button>
      ) : null}
    </div>
  );
}
