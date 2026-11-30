import { describe, expect, it } from "vitest";
import { layoutVault } from "./layout";
import type { NoteNode, Vault } from "./types";

function note(id: string, title = id): NoteNode {
  return { id, title, body: "", tags: [], createdAt: 0, updatedAt: 0 };
}

function vault(notes: NoteNode[], pairs: Array<[string, string]>): Vault {
  return {
    version: 1,
    nodes: Object.fromEntries(notes.map((n) => [n.id, n])),
    edges: pairs.map(([from, to], order) => ({ from, to, order, origin: "manual" })),
    focusId: null,
  };
}

const angle = (cx: number, cy: number, x: number, y: number) =>
  (Math.atan2(y - cy, x - cx) * 180) / Math.PI;

describe("radial force layout", () => {
  it("returns finite positions for every node and edge", () => {
    const layout = layoutVault(
      vault([note("a"), note("b"), note("c"), note("d")], [
        ["a", "b"],
        ["a", "c"],
        ["b", "d"],
      ]),
    );
    expect(layout.nodes).toHaveLength(4);
    expect(layout.edges).toHaveLength(3);
    for (const placed of layout.nodes) {
      expect(Number.isFinite(placed.x)).toBe(true);
      expect(Number.isFinite(placed.y)).toBe(true);
      expect(placed.x).toBeGreaterThanOrEqual(0);
      expect(placed.y).toBeGreaterThanOrEqual(0);
    }
  });

  it("keeps edges near the spring rest length", () => {
    const layout = layoutVault(
      vault([note("a"), note("b"), note("c")], [
        ["a", "b"],
        ["b", "c"],
      ]),
    );
    for (const edge of layout.edges) {
      const distance = Math.hypot(edge.to.cx - edge.from.cx, edge.to.cy - edge.from.cy);
      expect(distance).toBeGreaterThan(110);
      expect(distance).toBeLessThan(290);
    }
  });

  it("spreads a parent and two children about 120° apart", () => {
    const layout = layoutVault(
      vault([note("p"), note("a"), note("b"), note("c")], [
        ["p", "a"],
        ["a", "b"],
        ["a", "c"],
      ]),
    );
    const byId = new Map(layout.nodes.map((node) => [node.node.id, node]));
    const center = byId.get("a")!;
    const angles = ["p", "b", "c"].map((id) =>
      angle(center.cx, center.cy, byId.get(id)!.cx, byId.get(id)!.cy),
    );
    angles.sort((x, y) => x - y);
    const gaps = [
      angles[1] - angles[0],
      angles[2] - angles[1],
      360 - (angles[2] - angles[0]),
    ];
    for (const gap of gaps) {
      expect(Math.abs(gap - 120)).toBeLessThan(45);
    }
  });

  it("is deterministic", () => {
    const graph = vault([note("a"), note("b")], [["a", "b"]]);
    expect(layoutVault(graph)).toEqual(layoutVault(graph));
  });

  it("handles an empty vault", () => {
    expect(layoutVault(vault([], []))).toEqual({ nodes: [], edges: [], width: 0, height: 0 });
  });
});
