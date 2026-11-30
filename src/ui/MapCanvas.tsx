import type { GraphLayout } from "../graph/layout";
import type { ID } from "../graph/types";
import { MapNode, type Relation } from "./MapNode";
import { PlusIcon } from "./icons";

interface Props {
  layout: GraphLayout;
  focusId: ID | null;
  view: { x: number; y: number; scale: number };
  related: { up: Set<ID>; down: Set<ID> };
  onOpen: (id: ID) => void;
  onCreate: () => void;
}

export function MapCanvas({ layout, focusId, view, related, onOpen, onCreate }: Props) {
  const relationOf = (id: ID): Relation =>
    id === focusId ? "selected" : related.up.has(id) ? "up" : related.down.has(id) ? "down" : "idle";

  return (
    <>
      {layout.nodes.length > 0 && (
        <svg className="map__svg" width="100%" height="100%" aria-label="Tree map">
          <g
            className="map__plane"
            transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}
          >
            {layout.edges.map((edge) => {
              const hot = edge.from.node.id === focusId || edge.to.node.id === focusId;
              return (
                <g key={`${edge.from.node.id}-${edge.to.node.id}`}>
                  <path
                    d={edge.path}
                    className={`map-edge${hot ? " is-hot" : ""}`}
                    vectorEffect="non-scaling-stroke"
                  />
                  <polygon
                    points={edge.arrow}
                    className={`map-arrow${hot ? " is-hot" : ""}`}
                  />
                </g>
              );
            })}

            {layout.nodes.map((placed) => {
              const relation = relationOf(placed.node.id);
              return (
                <MapNode
                  key={placed.node.id}
                  placed={placed}
                  relation={relation}
                  dim={Boolean(focusId) && relation === "idle"}
                  onOpen={() => onOpen(placed.node.id)}
                />
              );
            })}
          </g>
        </svg>
      )}

      {!layout.nodes.length && (
        <div className="map__empty">
          <p className="kicker kicker--ink">
            <span className="kicker__dot" />
            Empty tree
          </p>
          <h1>Start a thread.</h1>
          <p>Every note is a branch. Click a node to open it here on the map.</p>
          <button type="button" className="btn btn--primary" onClick={onCreate}>
            <PlusIcon /> New note
          </button>
        </div>
      )}

      {layout.nodes.length > 0 && (
        <p className="map__hint">Drag nodes or the canvas · Scroll to zoom · Click to open</p>
      )}
    </>
  );
}
