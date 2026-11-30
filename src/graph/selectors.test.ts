import { describe, expect, it } from "vitest";
import { addEdge, createNote } from "./mutations";
import { childrenOf, parentsOf, searchNotes } from "./selectors";
import type { Vault } from "./types";

function link(vault: Vault, from: string, to: string): Vault {
  const result = addEdge(vault, from, to, "manual");
  if (!result.ok) throw new Error(result.error);
  return result.vault;
}

function fixture() {
  let vault: Vault = { version: 1, nodes: {}, edges: [], focusId: null };
  const ids: Record<string, string> = {};
  for (const title of ["Alpha", "Beta", "Gamma", "Delta"]) {
    const result = createNote(vault, title, `${title} body`, [title.toLowerCase()]);
    if (!result.ok || !result.nodeId) throw new Error("fixture failed");
    vault = result.vault;
    ids[title] = result.nodeId;
  }
  vault = link(vault, ids.Alpha, ids.Beta);
  vault = link(vault, ids.Alpha, ids.Gamma);
  return { vault, ids };
}

describe("selectors", () => {
  it("orders children and derives parents", () => {
    const { vault, ids } = fixture();
    const kids = childrenOf(vault, ids.Alpha);
    expect(kids.map((n) => n.title)).toEqual(["Beta", "Gamma"]);
    expect(parentsOf(vault, ids.Beta).map((n) => n.title)).toEqual(["Alpha"]);
    expect(parentsOf(vault, ids.Delta)).toHaveLength(0);
  });

  it("ranks title matches above body matches", () => {
    let vault: Vault = { version: 1, nodes: {}, edges: [], focusId: null };
    const a = createNote(vault, "Sourdough starter");
    if (!a.ok) throw new Error("fixture failed");
    vault = a.vault;
    const b = createNote(vault, "Notes", "the sourdough starter lives here");
    if (!b.ok) throw new Error("fixture failed");
    vault = b.vault;

    const hits = searchNotes(vault, "sourdough");
    expect(hits[0].title).toBe("Sourdough starter");
    expect(hits).toHaveLength(2);
  });

  it("returns nothing for a missing query", () => {
    const { vault } = fixture();
    expect(searchNotes(vault, "zzz")).toHaveLength(0);
  });
});
