import type { PlacedNode } from "../graph/layout";
import { NODE_H, NODE_W } from "../graph/layout";

export type Relation = "selected" | "up" | "down" | "idle";

interface Props {
  placed: PlacedNode;
  relation: Relation;
  dim: boolean;
  onOpen: () => void;
}

export function MapNode({ placed, relation, dim, onOpen }: Props) {
  const { node, scale } = placed;
  const initial = node.title.trim().charAt(0).toUpperCase() || "•";
  return (
    <button
      type="button"
      className={`map-node map-node--${relation}${dim ? " map-node--dim" : ""}`}
      style={{
        left: placed.x,
        top: placed.y,
        width: NODE_W,
        height: NODE_H,
        transform: scale !== 1 ? `scale(${scale})` : undefined,
      }}
      data-id={node.id}
      onClick={onOpen}
      aria-pressed={relation === "selected"}
      aria-label={`Open ${node.title}`}
      title={node.title}
    >
      <span className="map-node__circle">
        <span className="map-node__initial">{initial}</span>
      </span>
      <span className="map-node__title">{node.title}</span>
    </button>
  );
}
