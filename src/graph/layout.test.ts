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

  it("scales each depth by the shrink factor", () => {
    const scaled = layoutVault(
      vault([note("a"), note("b"), note("c")], [
        ["a", "b"],
        ["b", "c"],
      ]),
      { scaleByDepth: true, depthFactor: 0.8 },
    );
    const byId = new Map(scaled.nodes.map((node) => [node.node.id, node]));
    expect(byId.get("a")!.scale).toBe(1);
    expect(byId.get("b")!.scale).toBeCloseTo(0.8);
    expect(byId.get("c")!.scale).toBeCloseTo(0.64);
    for (const edge of scaled.edges) {
      expect(edge.arrow.split(" ")).toHaveLength(3);
    }
  });

  it("leaves nodes at full size when scaling is off", () => {
    const layout = layoutVault(vault([note("a"), note("b")], [["a", "b"]]));
    for (const node of layout.nodes) expect(node.scale).toBe(1);
  });

  it("keeps shrinking deep nodes without a floor", () => {
    const notes = ["a", "b", "c", "d", "e", "f", "g"].map((id) => note(id));
    const pairs = notes.slice(1).map((n, i) => [notes[i].id, n.id] as [string, string]);
    const layout = layoutVault(vault(notes, pairs), {
      scaleByDepth: true,
      depthFactor: 0.5,
    });
    const last = layout.nodes[layout.nodes.length - 1];
    expect(last.scale).toBeLessThan(0.05);
    expect(last.scale).toBeGreaterThan(0);
  });

  it("supports a 50% shrink per level and scales arrows with it", () => {
    const layout = layoutVault(
      vault([note("a"), note("b"), note("c")], [
        ["a", "b"],
        ["b", "c"],
      ]),
      { scaleByDepth: true, depthFactor: 0.5 },
    );
    const byId = new Map(layout.nodes.map((node) => [node.node.id, node]));
    expect(byId.get("a")!.scale).toBe(1);
    expect(byId.get("b")!.scale).toBeCloseTo(0.5);
    expect(byId.get("c")!.scale).toBeCloseTo(0.25);
    const arrowSpan = (points: string) => {
      const [tip, base] = points.split(" ").map((point) => point.split(",").map(Number));
      return Math.hypot(base[0] - tip[0], base[1] - tip[1]);
    };
    const rootEdge = layout.edges.find((e) => e.from.node.id === "a" && e.to.node.id === "b")!;
    const deepEdge = layout.edges.find((e) => e.from.node.id === "b" && e.to.node.id === "c")!;
    expect(arrowSpan(deepEdge.arrow)).toBeLessThan(arrowSpan(rootEdge.arrow));
  });

  it("pulls deep edges closer than root edges", () => {
    const notes = ["a", "b", "c", "d", "e"].map((id) => note(id));
    const pairs = notes.slice(1).map((n, i) => [notes[i].id, n.id] as [string, string]);
    const layout = layoutVault(vault(notes, pairs), {
      scaleByDepth: true,
      depthFactor: 0.8,
    });
    const distance = (from: string, to: string) => {
      const byId = new Map(layout.nodes.map((n) => [n.node.id, n]));
      return Math.hypot(byId.get(to)!.cx - byId.get(from)!.cx, byId.get(to)!.cy - byId.get(from)!.cy);
    };
    expect(distance("d", "e")).toBeLessThan(distance("a", "b"));
  });

  it("handles an empty vault", () => {
    expect(layoutVault(vault([], []))).toEqual({ nodes: [], edges: [], width: 0, height: 0 });
  });
});
