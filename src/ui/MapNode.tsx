import type { PlacedNode } from "../graph/layout";
import { CIRCLE_R } from "../graph/layout";

export type Relation = "selected" | "up" | "down" | "idle";

interface Props {
  placed: PlacedNode;
  relation: Relation;
  dim: boolean;
  onOpen: () => void;
}

function wrapTitle(title: string, max = 20): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of title.split(/\s+/)) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > max && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= 2) return lines;
  const second = lines[1].length > max - 1 ? lines[1].slice(0, max - 1) : lines[1];
  return [lines[0], `${second}…`];
}

export function MapNode({ placed, relation, dim, onOpen }: Props) {
  const { node, scale } = placed;
  const radius = CIRCLE_R * scale;
  const lines = wrapTitle(node.title);
  const fontSize = Math.max(4, 12 * scale);
  const lineHeight = 14 * scale;

  return (
    <g
      className={`map-node map-node--${relation}${dim ? " map-node--dim" : ""}`}
      transform={`translate(${placed.cx} ${placed.cy})`}
      data-id={node.id}
      role="button"
      tabIndex={0}
      aria-label={`Open ${node.title}`}
      aria-pressed={relation === "selected"}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
    >
      <circle className="map-node__ring" r={radius + 6} vectorEffect="non-scaling-stroke" />
      <circle className="map-node__hit" r={radius + 8} />
      <circle className="map-node__circle" r={radius} vectorEffect="non-scaling-stroke" />
      <text
        className="map-node__initial"
        fontSize={16 * scale}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {node.title.trim().charAt(0).toUpperCase() || "•"}
      </text>
      <text
        className="map-node__title"
        fontSize={fontSize}
        textAnchor="middle"
        dominantBaseline="hanging"
        y={radius + 9 * scale}
      >
        {lines.map((line, index) => (
          <tspan key={`${index}-${line}`} x={0} dy={index === 0 ? 0 : lineHeight}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}
