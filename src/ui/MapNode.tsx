import type { PlacedNode } from "../graph/layout";
import { NODE_H, NODE_W } from "../graph/layout";

export type Relation = "selected" | "up" | "down" | "idle";

interface Props {
  placed: PlacedNode;
  relation: Relation;
  dim: boolean;
  prev: number;
  next: number;
  onOpen: () => void;
}

export function MapNode({ placed, relation, dim, prev, next, onOpen }: Props) {
  const { node } = placed;
  return (
    <button
      type="button"
      className={`map-node map-node--${relation}${dim ? " map-node--dim" : ""}`}
      style={{ left: placed.x, top: placed.y, width: NODE_W, height: NODE_H }}
      onClick={onOpen}
      aria-pressed={relation === "selected"}
      aria-label={`Open ${node.title}`}
    >
      <span className="map-node__title">{node.title}</span>
      <span className="map-node__meta">
        {node.tags[0] ? <span className="map-node__tag">{node.tags[0]}</span> : <span />}
        <span className="map-node__degree" title={`${prev} previous, ${next} next`}>
          ←{prev} →{next}
        </span>
      </span>
    </button>
  );
}
