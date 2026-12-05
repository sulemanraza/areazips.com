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
  return (
    <div className="ov ov-tl">
      <button
        type="button"
        className="btn zbtn"
        aria-label="Zoom in"
        onClick={() => onZoom(1 / ZOOM_STEP)}
      >
        <Icon name="zoom-in" size={16} />
      </button>
      <button
        type="button"
        className="btn zbtn"
        aria-label="Zoom out"
        onClick={() => onZoom(ZOOM_STEP)}
      >
        <Icon name="zoom-out" size={16} />
      </button>
      <button
        type="button"
        className="btn zbtn"
        aria-label="Fit map to results"
        onClick={onFit}
      >
        <Icon name="fit" size={16} />
      </button>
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
