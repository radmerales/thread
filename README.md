# Thread

A local-first notes app built on a **tree**. The mindmap is the main surface: circular notes arrange radially, and clicking one opens it in the inspector on the right.

The demo vault is a nested learning-LLMs knowledge tree: foundations, transformer internals, training, applications, and practice. Every note has at most one previous note and any number of next notes — branches all the way down.

## What it does

- **Mindmap first** — the whole tree is always on screen as circular nodes. Children are spread at equal angles around their parent, so a note with one parent and two children is framed by three neighbours about 120° apart.
- **Force layout** — notes repel each other and edges pull to a fixed length. Drag a node anywhere; release, and it springs back into the balanced layout.
- **Depth scaling** — the map settings (gear icon) can shrink each level to 80% of its parent, so deep branches take less room. Choose 10%, 20%, 30%, or 50% smaller per level, or turn it off. Distance is measured from the root, with no size floor: deep branches and their arrows keep shrinking. The canvas has no bounds, so the tree can grow as far as you like.
- **Sharp zoom** — the map is vector SVG, so text and arrows stay crisp at any zoom. Focusing a depth-scaled node compensates for its size, so even a tiny leaf opens at its full, normal size.
- **Links navigate both panes** — clicking a `[[link]]` in the live preview opens that note in the inspector and centers/zooms to its node on the map.
- **Inspector** — clicking a node zooms in, centers it, and opens its note in the right half of the screen. Closing the note zooms back out.
- **Tree rules** — a note can only follow one previous note, but it can branch into many. Extra parents are refused, and a link that would loop stays a plain mention.
- **Writing grows the tree** — type `[[Another note]]` and the node is created and linked automatically. Existing notes keep their place.
- **Live preview** — one editable pane with rendered markdown, not a separate write/preview split. Links, headings, lists, quotes, tables and code all stay live.
- **Search** — `⌘K` / `Ctrl+K` palette over titles, tags, and body text. Selecting a result opens it in the inspector.
- **Local-first** — the vault lives in IndexedDB in your browser. Export a JSON backup or a Markdown archive; import a JSON vault.
- **No backend** — static build, deployed to GitHub Pages.

## Rules the tree enforces

1. A note has at most one previous note; branching happens on the child side.
2. No self-links, no duplicate edges, no cycles.
3. Titles are unique; wikilinks resolve by title. Renaming rewrites references.
4. Deleting a note removes its edges; the inspector falls back to a neighbour.
5. Map positions are never saved — the force layout is the source of truth.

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

Source files stay under 300 lines (`scripts/check-loc.mjs`), pure graph logic lives in `src/graph/` (including the radial force layout), and the store is the only place that touches persistence. Runtime dependencies: React, Zustand, idb-keyval, marked.

## Keyboard

| Key | Action |
| --- | --- |
| `⌘K` / `Ctrl+K` | Search / command palette |
| `↑` `↓` `↵` | Move and open in the palette |
| `Esc` | Close the palette, then the inspector |
| `Enter` on a title | Commit a rename |
| `[[` in the body | Create and link a new note |
| Drag a node | Pull it out of place; it springs back |
| Drag / scroll | Pan / zoom the map |

## Theme

Clean and neutral, in the spirit of GitHub and OpenAI: system UI fonts, white surfaces, 1px hairline borders, a single blue accent, and soft layered shadows. Upstream links use a muted amber, downstream links a muted green. No webfonts, no decorative texture. The map's faint dot grid is the only ornament.
