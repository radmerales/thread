import { describe, expect, it } from "vitest";
import { addEdge, createNote } from "./mutations";
import {
  childCandidates,
  childrenOf,
  parentCandidates,
  parentsOf,
  searchNotes,
} from "./selectors";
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
  it("orders children by edge order", () => {
    const { vault, ids } = fixture();
    const kids = childrenOf(vault, ids.Alpha);
    expect(kids.map((n) => n.title)).toEqual(["Beta", "Gamma"]);
    expect(parentsOf(vault, ids.Beta).map((n) => n.title)).toEqual(["Alpha"]);
  });

  it("excludes ancestors from child candidates", () => {
    const { vault, ids } = fixture();
    const titles = childCandidates(vault, ids.Beta).map((n) => n.title);
    expect(titles).not.toContain("Alpha");
    expect(titles).toContain("Delta");
  });

  it("excludes descendants from parent candidates", () => {
    const { vault, ids } = fixture();
    const titles = parentCandidates(vault, ids.Alpha).map((n) => n.title);
    expect(titles).not.toContain("Beta");
    expect(titles).not.toContain("Gamma");
    expect(titles).toContain("Delta");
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
});
