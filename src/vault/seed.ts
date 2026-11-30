import type { Edge, NoteNode, Vault } from "../graph/types";

interface SeedNote {
  id: string;
  title: string;
  tags: string[];
  body: string;
  next: string[];
}

const NOTES: SeedNote[] = [
  {
    id: "starter",
    title: "Sourdough starter",
    tags: ["basics", "starter"],
    next: ["feed", "plan"],
    body: `The living culture that makes the whole loaf rise. Keep it warm, feed it, and it will outlast you.

This tree has two branches: the starter routine and the bake plan. Follow either one; each path keeps its own children.

> A starter is a pet that smells like yogurt and forgives neglect.

- [[Feed the starter]] — the routine
- [[Plan the bake]] — the schedule`,
  },
  {
    id: "feed",
    title: "Feed the starter",
    tags: ["routine"],
    next: ["levain"],
    body: `Twice a day, discard half and add equal weights of flour and water.

1. Discard down to 50 g.
2. Add 50 g flour and 50 g water.
3. Stir, cover, leave at room temperature.

A fed starter doubles in 4–6 hours. That is the window you are chasing.

**Next:** [[Build the levain]]`,
  },
  {
    id: "plan",
    title: "Plan the bake",
    tags: ["schedule"],
    next: ["timeline"],
    body: `Work backwards from when you want bread.

| Step | Time |
| --- | --- |
| Levain | 6 h |
| Bulk | 4 h |
| Cold retard | overnight |
| Bake | 45 min |

If you want bread at 9am, start the levain at 3pm the day before.

**Next:** [[Make a timeline]]`,
  },
  {
    id: "timeline",
    title: "Make a timeline",
    tags: ["schedule"],
    next: [],
    body: `## Bake day

- **3pm** — build the levain
- **9pm** — mix and bulk
- **1am** — shape and refrigerate
- **8am** — preheat the oven
- **9am** — bake

A leaf in the tree: this branch ends here.`,
  },
  {
    id: "levain",
    title: "Build the levain",
    tags: ["levain"],
    next: ["mix"],
    body: `A levain is a small, fresh offshoot of the starter, built for one bake.

- 20 g ripe starter
- 100 g water
- 100 g flour

Leave it covered until it domes and passes the float test, about 5–6 hours.

**Next:** [[Mix the dough]]`,
  },
  {
    id: "mix",
    title: "Mix the dough",
    tags: ["dough"],
    next: ["bulk"],
    body: `Combine and rest.

- 500 g flour
- 350 g water
- 100 g levain
- 10 g salt

Mix flour and water first and rest for 30 minutes, then add the levain and salt. Squeeze, fold, and slap until it comes together.

**Next:** [[Bulk ferment]]`,
  },
  {
    id: "bulk",
    title: "Bulk ferment",
    tags: ["dough", "time"],
    next: ["boule", "batard"],
    body: `Four hours at roughly 24°C, with a set of stretch-and-folds every 45 minutes for the first three hours.

You are looking for a 50–75% rise, a domed surface, and a few visible bubbles at the edges.

When it is ready, divide and choose a shape:

- [[Shape the boule]] — round, for a dutch oven
- [[Shape the bâtard]] — oval, for a longer loaf`,
  },
  {
    id: "boule",
    title: "Shape the boule",
    tags: ["shaping"],
    next: ["bakeboule"],
    body: `Round the dough against the bench with a cupped hand. Build tension across the top, then rest it seam-side down in a floured banneton.

**Next:** [[Bake the boule]]`,
  },
  {
    id: "bakeboule",
    title: "Bake the boule",
    tags: ["oven"],
    next: ["coolboule"],
    body: `Preheat the dutch oven to 250°C for at least 45 minutes.

1. Tip the boule onto parchment and score it.
2. Bake covered for 20 minutes.
3. Uncover, drop to 230°C, and bake 20–25 minutes more.

**Next:** [[Cool the boule]]`,
  },
  {
    id: "coolboule",
    title: "Cool the boule",
    tags: ["finish"],
    next: [],
    body: `Wait at least an hour before cutting. The crumb is still setting, and cutting early makes it gummy.

Then slice thick and butter generously. This branch ends here.`,
  },
  {
    id: "batard",
    title: "Shape the bâtard",
    tags: ["shaping"],
    next: ["bakebatard"],
    body: `Pat the dough into a rough rectangle, fold the long sides in, then roll it away from you. Seal the seam with the heel of your hand.

The bâtard gives you more crust per slice. Rest it seam-up in an oval banneton.

**Next:** [[Bake the bâtard]]`,
  },
  {
    id: "bakebatard",
    title: "Bake the bâtard",
    tags: ["oven"],
    next: ["coolbatard"],
    body: `Preheat the oven and stone to 250°C.

1. Score the bâtard at a shallow angle.
2. Bake with steam for 20 minutes.
3. Finish dry at 230°C for 15–20 minutes.

**Next:** [[Cool the bâtard]]`,
  },
  {
    id: "coolbatard",
    title: "Cool the bâtard",
    tags: ["finish"],
    next: [],
    body: `Cool on a wire rack for at least an hour so the crust stays crisp and the crumb sets.

This branch ends here. Start a new branch for the next bake.`,
  },
];

export function seedVault(): Vault {
  const base = Date.now();
  const nodes: Record<string, NoteNode> = {};
  const edges: Edge[] = [];
  const byId = new Map(NOTES.map((n) => [n.id, n]));

  NOTES.forEach((note, index) => {
    nodes[note.id] = {
      id: note.id,
      title: note.title,
      body: note.body,
      tags: note.tags,
      createdAt: base + index,
      updatedAt: base + index,
    };
    note.next.forEach((to, order) => {
      if (!byId.has(to)) return;
      edges.push({ from: note.id, to, order, origin: "body" });
    });
  });

  return { version: 1, nodes, edges, focusId: null };
}
