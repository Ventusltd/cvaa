---
vaccine: preservation-manifest
generation: "202612070039"
dose: every-deploy
---
Disease
A new version drops something the owner had, and nobody records it, so nobody decides it. At cosmic 018159d the towers drawn at vertices went to none, and the release said nothing of it. The loss was found by eye, hours later.

Symptom
In a built site whose generations carry GV1's seal (pilot-<id>/manifest.json):
- once one generation carries a manifest, a later generation has none;
- a manifest's preservation record (changes) names the wrong generation as the one it was cut from (inherits);
- a manifest lists a removed module without a ruling.

A ruling is an entry in changes.rulings for that module that names an owner's addendum, a relay or a ruling. Or it is the pointer commit that took the generation live, naming the module beside an addendum or relay. Healthy example: 4b lists 4's modules as inherited, plus "132 kV at height: improved". Diseased example: 018159d.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.sites || !D.sites.length) return { skip: 'no built Drone View site in this target (run inoculate on the deploy folder)' };
  const RULING = /\baddendum\s+\d+|\bRELAY-\d+|\bruling\b/i;
  const out = []; let any = false;
  for (const s of D.sites) {
    if (!s.index) continue;
    const at = s.root === '.' ? '' : s.root + '/';
    const gens = s.index.gens || []; let sealed = false, prev = null;
    for (const g of gens) {
      const f = s.folders[g.id];
      if (!f) { prev = g.id; continue; }
      const m = f.manifest;
      if (!m) { if (sealed) out.push(`${at}pilot-${g.id}/ has no manifest.json: what it kept, changed or removed is not recorded`); prev = g.id; continue; }
      sealed = any = true;
      if (prev && m.changes.inherits && m.changes.inherits !== prev) out.push(`${at}pilot-${g.id}/manifest.json says it was cut from ${m.changes.inherits}, the generation before it is ${prev}`);
      const pc = (D.pointerCommits || []).filter(c => c.generation === g.id).map(c => `${c.subject}\n${c.body || ''}`).join('\n');
      for (const r of m.changes.removed || []) {
        const why = (m.changes.rulings || {})[r];
        const byPointer = pc && pc.includes(r) && RULING.test(pc);
        if (!(why && RULING.test(String(why))) && !byPointer) out.push(`${at}pilot-${g.id} removes ${r} with no ruling (an owner addendum or relay in manifest changes.rulings, or in the pointer commit that took it live)`);
      }
      prev = g.id;
    }
  }
  if (!any) return { skip: 'no generation here carries a manifest.json yet (GV1\'s seal, drone_seal.py); coming with pkg/GV1' };
  return out;
};
```

Dose
Run on every deploy folder. The manifest records modules, file by file. A visible feature that changes inside a kept module is not a removed file. Its drawn count going to zero is caught by rule-filter-empties-real-data, and its look by ART-1's picture gate. "Improved" is a person's word and goes in the pointer commit (GV1).

Status on 7 December 2026: coming. It skips until GV1's seal writes manifest.json into each generation (pkg/GV1, on IG6's generations).

Provenance
Proposal 1 of H1 (neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/school/VACCINE-PROPOSALS-H1.md, 7 December 00:05Z), from GA-S2 part 5 check 4 and the preservation rule in ops/RULES.md (23:22). GRIDATLAS-WAY.md rule 5. PROTECT-1 point 4. Filed by IG4 on owner addendum 54, at the coordinator's request.
