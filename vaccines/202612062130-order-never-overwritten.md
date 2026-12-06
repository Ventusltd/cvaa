---
vaccine: order-never-overwritten
generation: "202612062130"
dose: every-commit
---
Disease
An order or record file is written over by another one filed under the same name, usually by a second writer in the same minute. The first text is gone from the tree, and every message that pointed to it now points to something else.

Symptom
In the history of a tracked `orders/*.md` or `RELAY-*.md` file, one commit changes the title line and keeps under half of the earlier version's lines, and the replaced text lives in no current file of the same folder. A rewrite that keeps the title, an appended erratum, or an overwrite whose first text was put back (in the same file or in a sibling such as RELAY-1850-A8.md) is not a symptom.

Antibody
```js
export default ({ orders }) => {
  if (!orders) return { skip: 'no git history, or no tracked orders/*.md or RELAY-*.md here' };
  const out = orders.events.filter(e => !e.recovered).map(e =>
    `${e.path}: ${e.by} wrote "${e.newTitle}" over "${e.lostTitle}" (${e.lost}), keeping ${e.kept}% of its lines; the replaced text is in no file of that folder. Restore it from ${e.lost} under a new name, and make the writer refuse an existing file`);
  if (orders.truncated) out.push(`more than 300 modified order files; only the first 300 were read, so the history is not fully checked`);
  if (!out.length && orders.shallow) return { skip: 'shallow clone: an overwrite older than the visible history cannot be seen; check out with full history' };
  return out;
};
```

Dose
On every commit that touches an orders or relay folder, with full history (actions/checkout fetch-depth: 0). The cure is in the writer, not in the reader: the tool that files an order or record refuses to write over an existing file (open with exclusive create, or check and stop), and a deliberate replacement keeps the old text as <name>-rN. For the neural-link ledger that is neural.py `put` (V4 review finding 6a); this vaccine is the check that holds until that change lands and after. Applies to repositories with tracked orders/*.md or RELAY-*.md files; elsewhere the antibody reports a skip, never immune. On the neural-link clone of 6 December 2026 it reports SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/orders/RELAY-1830.md: c981ced (18:30Z) replaced the WP12 READY relay of 2b89de0, which no file now holds; RELAY-1850.md (overwritten by 8ded4bc, restored by ff16763, the second text kept in RELAY-1850-A8.md) stays silent, as it should. It also reports orders/SUN-1.md: a783732 (16:56Z) rewrote the order for owner addendum 15 and kept 22% of the first order, which no file now holds. That was deliberate, and by this rule a deliberate replacement keeps the first text as SUN-1-r1.md; adding that file cures the finding.

Provenance
neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/orders/RELAY-1850-A8.md, erratum: "the coordinator first wrote this relay over RELAY-1850.md (the B06 grant) at 18:50Z, because both were filed in the same minute" (commits 4a82b03, 8ded4bc, ff16763). V4's review of the swarm's tools (/tmp/vk/build/V4/REVIEW.md finding 6, 6 December 2026 21:05Z) listed six ways neural.py lets a writer overwrite a file or record; 6a is this one. Disease 6 of reports/VACCINES-1000.md; filed by lane C4 of orders/VACCINE-5.md on the owner's instruction of 21:11Z, 6 December 2026 ("assess it and implement it immediately").
