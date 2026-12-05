import { Icon } from "@/components/ui/Icon";

const ZOOM_STEP = 1.4;

type Props = {
  picking: boolean;
  /** Zoom factor: below 1 zooms in. */
  onZoom: (factor: number) => void;
  onFit: () => void;
  onPickMode: (on: boolean) => void;
  /** Full screen state; the button is hidden where the browser has no Fullscreen API. */
  fullscreen: { supported: boolean; on: boolean; toggle: () => void };
};

/** Zoom in / out, fit, "move center" and full screen buttons over the map (same for both maps). */
export function MapControls({
  picking,
  onZoom,
  onFit,
  onPickMode,
  fullscreen,
}: Props) {
  const zoomButtons = [
    { label: "Zoom in", icon: "zoom-in", onClick: () => onZoom(1 / ZOOM_STEP) },
    { label: "Zoom out", icon: "zoom-out", onClick: () => onZoom(ZOOM_STEP) },
    { label: "Fit map to results", icon: "fit", onClick: onFit },
  ] as const;
  return (
    <div className="ov ov-tl">
      {zoomButtons.map((b) => (
        <button
          key={b.label}
          type="button"
          className="btn zbtn"
          aria-label={b.label}
          onClick={b.onClick}
        >
          <Icon name={b.icon} size={16} />
        </button>
      ))}
      <button
        type="button"
        className="btn zbtn"
        aria-pressed={picking}
        aria-label="Move center: click the map"
        onClick={() => onPickMode(!picking)}
      >
        <Icon name="crosshair" size={16} />
      </button>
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
