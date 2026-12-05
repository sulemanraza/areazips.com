import { Icon } from "@/components/Icon";

const ZOOM_STEP = 1.4;

type Props = {
  picking: boolean;
  /** Zoom factor: below 1 zooms in. */
  onZoom: (factor: number) => void;
  onFit: () => void;
  onPickMode: (on: boolean) => void;
};

/** Zoom in / out, fit and "move center" buttons over the map. */
export function MapControls({ picking, onZoom, onFit, onPickMode }: Props) {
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
    </div>
  );
}
