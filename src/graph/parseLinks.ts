import { marked } from "marked";
import type { ID, Vault } from "./types";
import { findByTitle } from "./selectors";
import { wouldCycle } from "./cycle";

export const WIKILINK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

/** Titles referenced by `[[...]]`, unique and in reading order. */
export function extractLinks(body: string): string[] {
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const match of body.matchAll(WIKILINK)) {
    const title = match[1].trim();
    const key = title.toLowerCase();
    if (!title || seen.has(key)) continue;
    seen.add(key);
    titles.push(title);
  }
  return titles;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const escapeAttr = (s: string) => escapeHtml(s).replace(/"/g, "&quot;");

/**
 * Renders note markdown. Raw HTML is escaped; wikilinks become app links,
 * unresolved titles become stubs, and cycle-closing links become blocked.
 */
export function renderMarkdown(body: string, vault: Vault, fromId?: ID): string {
  const safe = escapeHtml(body);
  const linked = safe.replace(WIKILINK, (_full, rawTitle: string, label?: string) => {
    const title = rawTitle.trim();
    const text = (label ?? rawTitle).trim();
    const target = findByTitle(vault, title);
    if (!target) {
      return `<span class="wl wl-stub" data-wikilink="${escapeAttr(title)}">${text}</span>`;
    }
    if (fromId && wouldCycle(vault.edges, fromId, target.id)) {
      return `<span class="wl wl-blocked" data-wikilink="${escapeAttr(title)}" title="This link would create a cycle">${text}</span>`;
    }
    return `<a class="wl" href="#/n/${target.id}" data-wikilink="${escapeAttr(target.title)}">${text}</a>`;
  });
  return marked.parse(linked, { async: false, breaks: true }) as string;
}
