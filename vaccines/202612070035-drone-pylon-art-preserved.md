---
vaccine: drone-pylon-art-preserved
generation: "202612070035"
dose: every-commit
---
Disease
The owner's pylon art went without his say-so. The 3D lattice towers with crossarms, rising nearest first, carried from the September art (energy-transition-simulator 202609282123) and the October pylons-real.js (globalgrid2050 9a12d0e2), were removed by cosmic 018159d (6 December 2026, 17:35Z) under a rule that emptied them on real data. The art came back as N4's pilot-pylons.js, which carries the lattice() and attach() tables from pilot.js. It must not go again unnoticed.

Symptom
In a tree that holds Drone View:
- tools/explore/theme/pilot-pylons.js is missing;
- the page does not load it (no tag in pilot.html, no 'pylons' entry in inject.py, not on pilot-need.js's on-demand list);
- the module has lost lattice() or attach(), or no longer draws the lattice (lattice(g).forEach);
- or, in the last 200 commits to pilot-pylons.js, pilot-lines3d.js or pilot.js, one commit removes 25 or more code lines that name the art (lattice, crossarm, tower, pylon, sag) and at least 10 more than it adds. 018159d took out 32 and put back 21: the new lines named towers in a rule that drew none.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.tree) return { skip: 'no Drone View in this tree' };
  const out = [], M = 'tools/explore/theme/pilot-pylons.js', p = D.pylons || {};
  if (!p.present) out.push(`${M} is missing: the lattice pylons (N4, the September and October art) are not in this tree`);
  else {
    if (!p.loaded) out.push(`${M} is in the tree but the page does not load it (pilot.html tag, inject.py 'pylons', or pilot-need.js)`);
    if (!p.lattice || !p.attach) out.push(`${M} has lost ${!p.lattice ? 'lattice()' : ''}${!p.lattice && !p.attach ? ' and ' : ''}${!p.attach ? 'attach()' : ''}: the tower tables carried from pilot.js`);
    else if (!p.latticeDrawn) out.push(`${M} keeps lattice() but no longer draws it (lattice(g).forEach)`);
  }
  for (const h of D.pylonHistory || []) out.push(`${h.sha.slice(0, 7)} removes ${h.removed - h.added} lines of pylon code net (${h.removed} out, ${h.added} in): ${String(h.subject).slice(0, 90)}`);
  return out;
};
```

Dose
Run on every commit. Pictures are the proof, and this vaccine is not a picture: it is the floor, and catches the module going or being cut off. ART-1's picture gate (headless/test_art1_gate.mjs, the bench at fixed places and heights compared with the September and October art) is the proof of the look. A removal can be the owner's decision. Then record it in the generation's preservation record (vaccine preservation-manifest), and ci.sh's baseline keeps the old commit's finding as measured.

Status on 7 December 2026: it runs tonight. On train/5-pre the module is present and loaded. The history finding names 018159d while that commit is inside the 200-commit window.

Provenance
GRIDATLAS-WAY.md rule 5, and STATUS.md part 9 rows "3D lattice pylons with crossarms along the lines" and "Pylons rising in order of distance" (018159d, addenda 5, 17 and 50). GRIDATLAS-SCHOOL addition of 23:50Z (the September and October comparison). N4's READY. H1's proposals (school/VACCINE-PROPOSALS-H1.md). Filed by IG4 on owner addendum 54.
