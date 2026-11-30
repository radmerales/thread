import type { GraphLayout } from "../graph/layout";
import type { ID } from "../graph/types";
import { MapNode, type Relation } from "./MapNode";
import { PlusIcon } from "./icons";

interface Props {
  layout: GraphLayout;
  focusId: ID | null;
  view: { x: number; y: number; scale: number };
  animating: boolean;
  related: { up: Set<ID>; down: Set<ID> };
  onOpen: (id: ID) => void;
  onCreate: () => void;
}

export function MapCanvas({ layout, focusId, view, animating, related, onOpen, onCreate }: Props) {
  const relationOf = (id: ID): Relation =>
    id === focusId ? "selected" : related.up.has(id) ? "up" : related.down.has(id) ? "down" : "idle";

  return (
    <>
      {layout.nodes.length > 0 && (
        <div
          className={`map__plane${animating ? " is-animating" : ""}`}
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
        >
          <svg className="map__edges" width={layout.width} height={layout.height} aria-hidden="true">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" className="map__arrow" />
              </marker>
              <marker id="arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" className="map__arrow map__arrow--hot" />
              </marker>
            </defs>
            {layout.edges.map((edge) => {
              const hot = edge.from.node.id === focusId || edge.to.node.id === focusId;
              return (
                <path
                  key={`${edge.from.node.id}-${edge.to.node.id}`}
                  d={edge.path}
                  className={`map-edge${hot ? " is-hot" : ""}`}
                  markerEnd={`url(#${hot ? "arrow-hot" : "arrow"})`}
                />
              );
            })}
          </svg>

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
        </div>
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
