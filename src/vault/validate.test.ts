import { describe, expect, it } from "vitest";
import { validateVault } from "./validate";

const node = (id: string, title: string) => ({
  id,
  title,
  body: "",
  tags: [],
  createdAt: 1,
  updatedAt: 1,
});

describe("validateVault", () => {
  it("accepts a well-formed vault", () => {
    const result = validateVault({
      version: 1,
      nodes: { a: node("a", "A"), b: node("b", "B") },
      edges: [{ from: "a", to: "b", order: 0, origin: "body" }],
      focusId: "a",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.vault.edges).toHaveLength(1);
      expect(result.vault.focusId).toBe("a");
    }
  });

  it("drops edges that form cycles", () => {
    const result = validateVault({
      nodes: { a: node("a", "A"), b: node("b", "B"), c: node("c", "C") },
      edges: [
        { from: "a", to: "b" },
        { from: "b", to: "c" },
        { from: "c", to: "a" },
      ],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.vault.edges).toHaveLength(2);
      expect(result.warnings[0]).toMatch(/cycle/i);
    }
  });

  it("rejects files without notes", () => {
    expect(validateVault({ nodes: {} }).ok).toBe(false);
    expect(validateVault(null).ok).toBe(false);
  });

  it("keeps an explicit null focus, so the map opens alone", () => {
    const result = validateVault({
      nodes: { a: node("a", "A") },
      edges: [],
      focusId: null,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.vault.focusId).toBeNull();
  });

  it("keeps only one parent per note", () => {
    const result = validateVault({
      nodes: { a: node("a", "A"), b: node("b", "B"), c: node("c", "C") },
      edges: [
        { from: "a", to: "c" },
        { from: "b", to: "c" },
      ],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.vault.edges).toHaveLength(1);
      expect(result.warnings[0]).toMatch(/one parent/i);
    }
  });
});
