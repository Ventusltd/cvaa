---
vaccine: drone-generations-immutable
generation: "202612070031"
dose: every-deploy
---
Disease
Each Drone View build overwrote explore-code/pilot/ in place. The version before it was not served anywhere, so there was nothing to go back to and nothing to compare with. A published version must never be edited again: a new version goes in a new folder.

Symptom
In a built site:
- a generation listed in pilot-generations.json has no folder pilot-<id>/;
- a generation's folder does not hash to the digest recorded when it was published;
- a pilot-<id>/ folder is not in the list;
- an id is listed twice;
- the list is not in publication order (ids sorted by their UTC minute);
- a generation's own manifest.json (GV1's seal) names a file whose bytes differ, or the folder holds a file the manifest does not list.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.sites || !D.sites.length) return { skip: 'no built Drone View site in this target (run inoculate on the deploy folder)' };
  const out = [];
  for (const s of D.sites) {
    const at = s.root === '.' ? '' : s.root + '/';
    if (s.error || !s.index) { out.push(`${at}pilot-generations.json: ${s.error || 'missing'}`); continue; }
    const gens = s.index.gens || [], seen = new Set();
    for (const g of gens) {
      if (seen.has(g.id)) out.push(`${at}pilot-generations.json lists ${g.id} twice`);
      seen.add(g.id);
      const f = s.folders[g.id];
      if (!f) { out.push(`${at}pilot-${g.id}/ is listed but missing: a published generation was deleted`); continue; }
      if (!f.digest) { out.push(`${at}pilot-${g.id}/ could not be hashed (${f.why})`); continue; }
      if (!g.digest) out.push(`${at}pilot-generations.json records no digest for ${g.id}`);
      else if (g.digest !== f.digest) out.push(`${at}pilot-${g.id}/ was edited after it was published: ${f.digest.slice(0, 12)} now, ${String(g.digest).slice(0, 12)} recorded`);
      if (f.manifest) {
        for (const b of f.manifest.bad) out.push(`${at}pilot-${g.id}/${b} differs from its own manifest.json`);
        for (const u of f.manifest.unlisted) out.push(`${at}pilot-${g.id}/${u} is not in its own manifest.json: added after publication`);
      }
    }
    for (const id of Object.keys(s.folders)) if (!seen.has(id)) out.push(`${at}pilot-${id}/ exists but pilot-generations.json does not list it`);
    const ids = gens.map(g => g.id);
    const sorted = [...ids].sort((a, b) => a.slice(0, 12).localeCompare(b.slice(0, 12)));
    if (ids.join() !== sorted.join()) out.push(`${at}pilot-generations.json is not in publication order: a generation was inserted or moved`);
  }
  if (D.hashTruncated && !out.length) return { skip: 'the hash budget ran out before every generation was read' };
  return out;
};
```

Dose
Run on every deploy, on the folder the deploy uploads, after the earlier generations have been carried forward. drone_fast.py publish refuses the same faults itself. This vaccine is the independent check, run by a program that did not write the folder. Edits that come back by a rebuild are caught here too, because every generation's recorded digest has to hold.

Status on 7 December 2026: it runs on IG6's sites (pkg/IG6). The per-file check uses GV1's manifest.json (pkg/GV1). It skips on a source tree.

Provenance
GRIDATLAS-WAY.md rule 2, from lesson GA-S3 (atlas/releases/ is immutable in GridAtlas). The same rule is GridAtlas's file guard in pr-file-size-guard.yml. IG6's READY ("Generations", 23:45Z) and PROTECT-1 point 4. Filed by IG4 on owner addendum 54.
