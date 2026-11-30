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
    body: `The living culture that makes the whole loaf rise. Keep it warm, feed it regularly, and it will outlast you.

This thread has **two starting moves**. Take either one, in any order. Both meet again before the dough is mixed.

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
    next: ["levain"],
    body: `Work backwards from when you want bread.

| Step | Time |
| --- | --- |
| Levain | 6 h |
| Bulk | 4 h |
| Cold retard | overnight |
| Bake | 45 min |

If you want bread at 9am, start the levain at 3pm the day before.

**Next:** [[Build the levain]]`,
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

Both the feeding route and the planning route arrive here. That is the point of this graph.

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
    next: ["retard"],
    body: `Round the dough against the bench with a cupped hand. Build tension across the top, then rest it seam-side down.

Place it in a floured banneton, seam up.

**Next:** [[Cold retard]]`,
  },
  {
    id: "batard",
    title: "Shape the bâtard",
    tags: ["shaping"],
    next: ["retard"],
    body: `Pat the dough into a rough rectangle, fold the long sides in, then roll it away from you. Seal the seam with the heel of your hand.

The bâtard gives you more crust per slice. Place it seam-up in an oval banneton.

**Next:** [[Cold retard]]`,
  },
  {
    id: "retard",
    title: "Cold retard",
    tags: ["time", "flavor"],
    next: ["bake"],
    body: `Cover the shaped dough and refrigerate for 8–16 hours.

The cold slows fermentation and builds flavor. It also firms the dough, which makes scoring easier.

Both shapes wait here overnight, side by side.

**Next:** [[Bake]]`,
  },
  {
    id: "bake",
    title: "Bake",
    tags: ["oven"],
    next: ["slice"],
    body: `Preheat the dutch oven to 250°C for at least 45 minutes.

1. Tip the dough onto parchment and score it.
2. Bake covered for 20 minutes.
3. Uncover, drop to 230°C, and bake 20–25 minutes more.

Dark is good. The ear is the reward.

**Next:** [[Cool and slice]]`,
  },
  {
    id: "slice",
    title: "Cool and slice",
    tags: ["finish"],
    next: [],
    body: `Wait at least an hour. The crumb is still setting, and cutting early makes it gummy.

Then slice thick, butter generously, and start a new thread for the next bake.

**This is a leaf:** nothing comes after it.`,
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

  return { version: 1, nodes, edges, focusId: "starter" };
}
