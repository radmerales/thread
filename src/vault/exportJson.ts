import type { Vault } from "../graph/types";

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const stamp = () => new Date().toISOString().slice(0, 10);

export function exportJson(vault: Vault) {
  downloadFile(`thread-${stamp()}.json`, JSON.stringify(vault, null, 2), "application/json");
}

/** One-way markdown export, ordered by title for a readable archive. */
export function exportMarkdown(vault: Vault) {
  const parts = Object.values(vault.nodes)
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((node) => {
      const tags = node.tags.length ? `\ntags: ${node.tags.join(", ")}\n` : "";
      return `# ${node.title}\n${tags}\n${node.body.trim()}\n`;
    });
  downloadFile(`thread-${stamp()}.md`, parts.join("\n\n---\n\n"), "text/markdown");
}
