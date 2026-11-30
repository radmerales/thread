import type { MapSettings } from "./mapSettings";
import { SettingsIcon } from "./icons";

interface Props {
  notes: number;
  links: number;
  scale: number;
  onZoom: (factor: number) => void;
  onFit: () => void;
  settings: MapSettings;
  onSettings: (patch: Partial<MapSettings>) => void;
}

export function MapBar({ notes, links, scale, onZoom, onFit, settings, onSettings }: Props) {
  const shrink = Math.round((1 - settings.depthFactor) * 100);
  return (
    <div className="map__bar">
      <span className="kicker kicker--ink">
        <span className="kicker__dot" />
        Mindmap
        <span className="map__stats">
          {notes} notes · {links} links
        </span>
      </span>
      <div className="map__tools">
        <button type="button" className="map__tool" onClick={() => onZoom(1 / 1.2)} aria-label="Zoom out">
          −
        </button>
        <span className="map__zoom">{Math.round(scale * 100)}%</span>
        <button type="button" className="map__tool" onClick={() => onZoom(1.2)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="map__tool map__tool--wide" onClick={onFit} title="Fit all notes">
          Fit
        </button>
        <details className="menu map__settings">
          <summary className="map__tool" title="Map settings" aria-label="Map settings">
            <SettingsIcon />
          </summary>
          <div className="menu__pop map__settings-pop">
            <label className="setting">
              <span>Scale by depth</span>
              <input
                type="checkbox"
                checked={settings.scaleByDepth}
                onChange={(event) => onSettings({ scaleByDepth: event.target.checked })}
              />
            </label>
            <label className="setting">
              <span>Each level</span>
              <select
                value={settings.depthFactor}
                disabled={!settings.scaleByDepth}
                onChange={(event) => onSettings({ depthFactor: Number(event.target.value) })}
              >
                <option value={0.9}>10% smaller</option>
                <option value={0.8}>20% smaller</option>
                <option value={0.7}>30% smaller</option>
                <option value={0.5}>50% smaller</option>
              </select>
            </label>
            <p className="setting__hint">
              Measured from the root. Each level is {shrink}% smaller than its parent.
            </p>
          </div>
        </details>
      </div>
    </div>
  );
}
