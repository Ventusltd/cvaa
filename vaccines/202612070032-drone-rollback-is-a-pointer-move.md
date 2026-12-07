---
vaccine: drone-rollback-is-a-pointer-move
generation: "202612070032"
dose: every-commit
---
Disease
Going back in Drone View was a git revert and an 18-minute rebuild from fresh clones. That rebuild does not give back the bytes that shipped: the estate and the data have moved on since. No rollback had ever been verified. GridAtlas goes back by moving one pointer onto bytes that already shipped and are still intact.

Symptom
- In a cosmic tree, a commit that changes the pointer tools/explore/theme/pilot-live.json also changes some other file. GV1's design allows exactly two files in such a commit: the pointer and its generated state, pilot-state.md. Going live and going back are each one such commit.
- In a built site whose target also carries the pointer, the pointer's way back (previous_generation) is not a published generation, or its folder no longer matches its recorded digest.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D) return { skip: 'not a Drone View tree or site' };
  const POINTER = 'tools/explore/theme/pilot-live.json', OK = new Set([POINTER, 'tools/explore/theme/pilot-state.md']);
  const out = [];
  for (const c of D.pointerCommits || []) {
    const extra = (c.files || []).filter(f => !OK.has(f));
    if (extra.length) out.push(`${c.sha.slice(0, 7)} moves the pointer and also changes ${extra.slice(0, 5).join(', ')}${extra.length > 5 ? ` and ${extra.length - 5} more` : ''}: going live or back must change only ${POINTER} and pilot-state.md`);
  }
  const P = D.pointer;
  if (P && P.error) out.push(`${POINTER} ${P.error}`);
  if (P && !P.error && P.previous && D.sites && D.sites.length) for (const s of D.sites) {
    if (!s.index) continue;
    const at = s.root === '.' ? '' : s.root + '/';
    const rec = (s.index.gens || []).find(g => g.id === P.previous), f = s.folders[P.previous];
    if (!rec || !f) out.push(`the way back ${P.previous} (previous_generation in ${POINTER}) is not a published generation in ${at}pilot-generations.json`);
    else if (rec.digest && f.digest && rec.digest !== f.digest) out.push(`the way back ${P.previous} no longer matches its recorded digest: going back would not restore the bytes that shipped`);
  }
  if (!P && !(D.pointerCommits || []).length) return { skip: 'no pointer yet (tools/explore/theme/pilot-live.json arrives with GV1); going back is still a revert and a rebuild' };
  return out;
};
```

Dose
Run on every commit of a cosmic tree, and on every deploy folder when the pointer is in the same target. The rollback drill itself, which serves the previous generation and compares every byte, needs a site. drone_seal.py rollback and drone-live-equals-pointer on the result do that. This vaccine holds the shape of the step: one pointer, bytes that already shipped.

Status on 7 December 2026: it skips until pilot-live.json exists (GV1's seal, pkg/GV1, after IG6's first generation; IG6's READY gives the order).

Provenance
GRIDATLAS-WAY.md rule 3, from lesson GA-S5 (rollback-composition.yml and docs/RELEASE.md: going back changes only atlas/current.json). GV1's drone_seal.py header ("Going live and rolling back are each one commit of this file and pilot-state.md, nothing else"). STATUS.md measures: no rollback had been verified by 6 December 2026. Filed by IG4 on owner addendum 54.
