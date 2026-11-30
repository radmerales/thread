import { describe, expect, it } from "vitest";
import { NODE_H, layoutVault } from "./layout";
import type { NoteNode, Vault } from "./types";

function note(id: string, title = id): NoteNode {
  return { id, title, body: "", tags: [], createdAt: 0, updatedAt: 0 };
}

function vault(ids: string[], pairs: Array<[string, string]>): Vault {
  return {
    version: 1,
    nodes: Object.fromEntries(ids.map((id) => [id, note(id)])),
    edges: pairs.map(([from, to], order) => ({ from, to, order, origin: "manual" })),
    focusId: null,
  };
}

describe("layoutVault", () => {
  it("assigns longest-path depth", () => {
    const layout = layoutVault(vault(["a", "b", "c", "d"], [["a", "b"], ["a", "c"], ["b", "d"], ["c", "d"]]));
    const byId = new Map(layout.nodes.map((n) => [n.node.id, n]));
    expect(byId.get("a")!.depth).toBe(0);
    expect(byId.get("b")!.depth).toBe(1);
    expect(byId.get("c")!.depth).toBe(1);
    expect(byId.get("d")!.depth).toBe(2);
    expect(layout.edges).toHaveLength(4);
  });

  it("keeps a chain on one horizontal line", () => {
    const layout = layoutVault(vault(["a", "b", "c"], [["a", "b"], ["b", "c"]]));
    const ys = layout.nodes.map((n) => n.y);
    expect(new Set(ys).size).toBe(1);
  });

  it("centers two branches around their shared parent", () => {
    const layout = layoutVault(vault(["a", "b", "c"], [["a", "b"], ["a", "c"]]));
    const byId = new Map(layout.nodes.map((n) => [n.node.id, n]));
    const middle = (byId.get("a")!.y + byId.get("b")!.y + byId.get("c")!.y) / 3;
    expect(Math.abs(middle - (byId.get("a")!.y + NODE_H / 2))).toBeLessThan(NODE_H);
  });

  it("never overlaps nodes in a layer and sizes the canvas", () => {
    const layout = layoutVault(vault(["a", "b", "c", "d"], [["a", "b"], ["a", "c"], ["a", "d"]]));
    const layer = layout.nodes.filter((n) => n.depth === 1).sort((x, y) => x.y - y.y);
    for (let i = 1; i < layer.length; i += 1) {
      expect(layer[i].y - layer[i - 1].y).toBeGreaterThanOrEqual(NODE_H);
    }
    expect(layout.width).toBeGreaterThan(0);
    expect(layout.height).toBeGreaterThan(0);
  });

  it("handles an empty vault", () => {
    expect(layoutVault(vault([], []))).toEqual({ nodes: [], edges: [], width: 0, height: 0 });
  });
});
