# Thread

A local-first notes app for **directed, acyclic thinking**. The mindmap is the main surface: every note is a node, and clicking one opens it in the inspector on the right.

Obsidian lets you build any graph, loops included. Thread refuses loops on purpose. Every trail has a root, a direction, and an end.

## What it does

- **Mindmap first** — the full DAG is always on screen, laid out in layers from root to leaf. Pan, zoom, and fit.
- **Inspector** — click any node and its note opens in the right-hand panel, with the map still visible.
- **Real DAG** — a note can have many parents and many children (diamonds are fine), but an edge that would close a cycle is rejected. In the editor it degrades to a mention so nothing is lost.
- **Writing creates direction** — `[[Another note]]` in the body means "this comes next". Previous links are derived from backlinks; the inspector has pickers for explicit links in either direction.
- **Markdown** — write / split / preview modes, with `[[` autocomplete limited to targets that keep the graph acyclic.
- **Search** — `⌘K` / `Ctrl+K` palette over titles, tags, and body text. Selecting a result opens it in the inspector.
- **Local-first** — the vault lives in IndexedDB in your browser. Export a JSON backup or a Markdown archive; import a JSON vault (cycles are removed with a warning).
- **No backend** — static build, deployed to GitHub Pages.

## Rules the graph enforces

1. Edges point forward: parent → child.
2. No self-links, no duplicate edges, no cycles.
3. Titles are unique; wikilinks resolve by title. Renaming rewrites references.
4. Deleting a note removes its edges; the inspector falls back to a neighbour.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # graph tests
npm run check:loc
npm run build
```

## Deploy

Live at **https://radmerales.github.io/thread/**.

Push to `main`. `.github/workflows/deploy.yml` runs tests, the 300-line check, and builds with `VITE_BASE=/<repo>/`, then deploys to GitHub Pages.

In the repository: **Settings → Pages → Source: GitHub Actions**. Live at `https://<user>.github.io/<repo>/`.

## Data

The vault is stored per-browser, per-origin. It is not synced between devices and clearing site data deletes it. Export a JSON backup before clearing storage. There is no account and no server; nothing leaves your browser.

## Code

Source files stay under 300 lines (`scripts/check-loc.mjs`), pure graph logic lives in `src/graph/` (including the layered DAG layout), and the store is the only place that touches persistence. Runtime dependencies: React, Zustand, idb-keyval, marked.

## Keyboard

| Key | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | Search / command palette |
| `↑` `↓` `↵` | Move and open in the palette |
| `Esc` | Close the palette, then the inspector |
| `Enter` on a title | Commit a rename |
| `[[` in the body | Link picker |
| Drag / scroll / double-click | Pan / zoom / fit the map |

## Theme

Clean and neutral, in the spirit of GitHub and OpenAI: system UI fonts, white surfaces, 1px hairline borders, a single blue accent, and soft layered shadows. Upstream links use a muted amber, downstream links a muted green. No webfonts, no decorative texture. The map's faint dot grid is the only ornament.
