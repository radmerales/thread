import { describe, expect, it } from "vitest";
import { findCycle } from "../graph/cycle";
import { extractLinks } from "../graph/parseLinks";
import { childrenOf, notes, parentsOf } from "../graph/selectors";
import { seedVault } from "./seed";

const vault = seedVault();
const all = notes(vault);

describe("learning-LLMs seed", () => {
  it("is a branched tree, not a single line", () => {
    expect(all.length).toBeGreaterThan(40);
    const roots = all.filter((note) => parentsOf(vault, note.id).length === 0);
    expect(roots).toHaveLength(1);
    expect(childrenOf(vault, roots[0].id).length).toBeGreaterThanOrEqual(4);
    expect(all.some((note) => childrenOf(vault, note.id).length >= 3)).toBe(true);
    expect(findCycle(vault.edges)).toBeNull();
    for (const note of all) {
      expect(parentsOf(vault, note.id).length).toBeLessThanOrEqual(1);
    }
  });

  it("reaches several nested levels", () => {
    const root = all.find((note) => parentsOf(vault, note.id).length === 0)!;
    const depth = new Map<string, number>([[root.id, 0]]);
    const queue = [root.id];
    while (queue.length) {
      const id = queue.shift()!;
      for (const child of childrenOf(vault, id)) {
        depth.set(child.id, (depth.get(id) ?? 0) + 1);
        queue.push(child.id);
      }
    }
    expect(Math.max(...depth.values())).toBeGreaterThanOrEqual(3);
  });

  it("keeps every body link aligned with its children", () => {
    for (const note of all) {
      const links = extractLinks(note.body).sort();
      const children = childrenOf(vault, note.id)
        .map((child) => child.title)
        .sort();
      expect(links).toEqual(children);
    }
  });

  it("uses unique titles", () => {
    const titles = all.map((note) => note.title.toLowerCase());
    expect(new Set(titles).size).toBe(titles.length);
  });
});
