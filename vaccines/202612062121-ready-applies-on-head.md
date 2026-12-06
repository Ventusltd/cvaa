---
vaccine: ready-applies-on-head
generation: "202612062121"
dose: every-commit
---
Disease
A package is marked ready while its hunks no longer apply on the head it is going into. The check was made on an older base ("applies clean on the tree as of now", "all apply to base/3b"); another change landed first, and the integrator finds the failure at merge time and the package has to be cut again.

Symptom
A READY record (a file named READY, READY.md or READY.txt) that offers a package to merge (it names a .diff or .patch, hunks, a pkg/ branch or a branch) and has no line that states the apply or merge check, its result and the commit it was made on: a line with "git apply --check", "applies clean(ly)" or "merges clean(ly)" and a commit sha. Or such a line whose sha is a commit of the tree under test that is not its head: the head has moved on since the check.

Antibody
```js
export default ({ readyRecords, commits = [] }) => {
  const R = (readyRecords || []).filter(r => /\.(diff|patch)\b|\bhunks?\b|\bpkg\/[\w.-]+|\bbranch\s+[\w./-]+/i.test(r.text));
  if (!R.length) return { skip: 'no READY record here offers a package to merge' };
  const head = commits[0] && commits[0].sha, known = commits.map(c => c.sha);
  const CHECK = /\bgit\s+apply\s+(?:-\S+\s+)*--check\b|\bappl(?:y|ies)\s+clean(?:ly)?\b|\bmerges?\s+clean(?:ly)?\b/i;
  const SHA = /\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/g;
  const out = [];
  for (const r of R) {
    const lines = r.text.split('\n'), proofs = [];
    lines.forEach((l, i) => { if (CHECK.test(l)) proofs.push({ i, shas: l.match(SHA) || [] }); });
    const named = proofs.filter(p => p.shas.length);
    if (!named.length) {
      out.push(proofs.length
        ? `${r.path}:${proofs[0].i + 1} says the package applies without naming the commit it was checked on; write the candidate's head sha on that line`
        : `${r.path}: offers a package to merge with no apply check on a named commit; add "git apply --check on <candidate head sha>: clean"`);
      continue;
    }
    if (!head) continue;   // a record store with no history here: the head the check names cannot be judged from this tree
    for (const p of named) for (const s of p.shas) {
      const full = known.find(k => k.startsWith(s.toLowerCase()));
      if (full && full !== head) out.push(`${r.path}:${p.i + 1} was checked on ${s}, but the head under test is ${head.slice(0, 7)}; check it again on the head before it is merged`);
    }
  }
  return out;
};
```

Dose
On every commit, and again by the queue just before a merge, run against the candidate tree. A READY names the head it was proven on, on one line with the check and its result ("git apply --check on train/4-pre 9bf1e0c: clean"); when the candidate moves, the queue repeats the check on the new head before it merges, and a package that no longer applies goes back to its author. Limits, stated: the antibody is data only and cannot run git apply, so it checks the record of the proof, not the proof; the staleness test works where the named commit is in the history of the tree under test (the candidate), and in a record store such as the Neural repository it checks only that the line exists. Where no READY offers a package, it reports a skip, never immune.

Provenance
Swarm of 6 December 2026, cosmic train 4. A7's READY (neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/reports/A7-work/READY, 20:33Z) said "All apply to base/3b"; on the candidate train/4-pre (9bf1e0c at 20:37Z, with WP15B merged) none of the four diffs applied with git apply, and A7 had to cut the lines, markers and lines3d diffs again (orders/RELAY-2040.md section 2). Yesterday's records in HIGHWAY-CHECKPOINT-20261206 carry the same shape ("applies clean on the tree as of now", "git apply --check passes against the wt as it is now"). Named disease 9 in reports/VACCINES-1000.md. Filed by C1 on the owner's order of 21:11Z ("ask 5x opus agents to assess it and implement it immediately"), order VACCINE-5.
