---
vaccine: drone-preview-boots-from-own-link
generation: "202612070037"
dose: every-deploy
---
Disease
A candidate is promoted without ever having run from its own address. If its page reaches into the live folder for any file, its preview link shows a mix of the candidate and live. The preview then proves nothing, and promoting it is a guess. GridAtlas runs every candidate from atlas/v/<generation>/ before the pointer moves.

Symptom
In a built site, a generation folder pilot-<id>/:
- has no index.html;
- has a build.json naming a commit other than the one pilot-generations.json recorded for it;
- or has an index.html that loads from the live copy, with an absolute "/explore-code/pilot/" or a relative "../pilot/" address, so its own link does not run its own files.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.sites || !D.sites.length) return { skip: 'no built Drone View site in this target (run inoculate on the deploy folder)' };
  const out = [];
  for (const s of D.sites) {
    if (!s.index) continue;
    const at = s.root === '.' ? '' : s.root + '/';
    for (const g of s.index.gens || []) {
      const f = s.folders[g.id];
      if (!f) continue;
      if (!f.hasIndex) { out.push(`${at}pilot-${g.id}/ has no index.html: its preview link cannot start`); continue; }
      if (g.sha && f.buildSha && g.sha !== f.buildSha) out.push(`${at}pilot-${g.id}/build.json names ${String(f.buildSha).slice(0, 12)}, the list recorded ${String(g.sha).slice(0, 12)}`);
      if (f.absLive) out.push(`${at}pilot-${g.id}/index.html loads ${f.absLive} file(s) from the live copy (/explore-code/pilot/ or ../pilot/): its preview is not itself`);
    }
  }
  return out;
};
```

Dose
Run on every deploy folder. This is the data part of rule 7. Booting each candidate at 390x844 with touch, and in WebKit, and passing the same journeys as live, is the browser part: drone_preview.py (GV1) and IG6b's depth test, with GV1's gate refusing to name a generation that has no check recorded.

Status on 7 December 2026: it runs on IG6's sites (pkg/IG6). IG6b makes links work at any folder depth (pkg/IG6b). It skips on a source tree.

Provenance
GRIDATLAS-WAY.md rule 7, from lessons GA-S15 and GA-S19 (GridAtlas's atlas/v/ preview flow). IG6's READY ("Beside pilot/, not pilot/v/: the page's relative links assume one level under explore-code/"). Filed by IG4 on owner addendum 54.
