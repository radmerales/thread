interface Props {
  notes: number;
  links: number;
  scale: number;
  onZoom: (factor: number) => void;
  onFit: () => void;
}

export function MapBar({ notes, links, scale, onZoom, onFit }: Props) {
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
      </div>
    </div>
  );
}
