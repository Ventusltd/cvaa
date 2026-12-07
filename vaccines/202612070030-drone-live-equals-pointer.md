---
vaccine: drone-live-equals-pointer
generation: "202612070030"
dose: every-deploy
---
Disease
Drone View is live as whatever main was at the last build. No pointer decides it, and nothing compares the bytes served at explore-code/pilot/ with the generation that was meant to be live. A rebuild can change live with no decision. This happened at cosmic 018159d (6 December 2026, 17:35Z): every pylon went, and nobody had chosen that.

Symptom
In a built site (a folder holding pilot-generations.json, as tools/explore/ci/drone_fast.py publish writes it):
- the list does not parse;
- the generation it calls live is not in the list, or has no folder;
- the live copy pilot/ differs from the live generation's folder (SHA-256 over every file's path and bytes, as drone_fast.py hashes it);
- pilot/build.json names another commit;
- the live folder no longer matches the digest recorded when it was published.

When the same target also carries the pointer tools/explore/theme/pilot-live.json (GV1's seal), each of these is also a symptom:
- the live generation is not the one the pointer names;
- the live generation's manifest is not the manifest the pointer pins;
- a module digest in the pointer differs from that generation's manifest.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.sites || !D.sites.length) return { skip: 'no built Drone View site in this target (run inoculate on the deploy folder, e.g. _site/explore-code)' };
  const out = [];
  for (const s of D.sites) {
    const at = s.root === '.' ? '' : s.root + '/';
    if (s.error || !s.index) { out.push(`${at}pilot-generations.json: ${s.error || 'missing'}`); continue; }
    const live = s.index.live, rec = (s.index.gens || []).find(g => g.id === live), f = s.folders[live];
    if (!live) { out.push(`${at}pilot-generations.json names no live generation`); continue; }
    if (!rec) out.push(`${at}pilot-generations.json calls ${live} live but does not list it`);
    if (!f) { out.push(`${at}pilot-${live}/ is missing: the live generation has no folder`); continue; }
    if (!f.digest) { out.push(`${at}pilot-${live}/ could not be hashed (${f.why}); live cannot be proven`); continue; }
    if (rec && rec.digest && rec.digest !== f.digest) out.push(`${at}pilot-${live}/ hashes to ${f.digest.slice(0, 12)}, not the ${String(rec.digest).slice(0, 12)} recorded when it was published`);
    if (!s.pilot) out.push(`${at}pilot/ is missing: nothing is served as live`);
    else if (s.pilot.digest !== f.digest) out.push(`${at}pilot/ (${String(s.pilot.digest).slice(0, 12)}) is not byte for byte the live generation ${live} (${f.digest.slice(0, 12)})`);
    if (s.pilot && rec && rec.sha && s.pilot.buildSha && s.pilot.buildSha !== rec.sha) out.push(`${at}pilot/build.json names commit ${String(s.pilot.buildSha).slice(0, 12)}, the live generation ${live} was built from ${String(rec.sha).slice(0, 12)}`);
    const P = D.pointer;
    if (P && !P.error && P.generation) {
      if (P.generation !== live) out.push(`tools/explore/theme/pilot-live.json names ${P.generation}, but ${at}pilot-generations.json serves ${live}`);
      else if (f.manifest) {
        if (P.manifest_sha256 && P.manifest_sha256 !== f.manifest.sha256) out.push(`pilot-live.json pins manifest ${String(P.manifest_sha256).slice(0, 12)}, ${at}pilot-${live}/manifest.json is ${f.manifest.sha256.slice(0, 12)}`);
        for (const [file, h] of Object.entries(P.cartridges || {})) if (h && f.manifest.cartridges[file] !== h) out.push(`pilot-live.json pins ${file} at ${String(h).slice(0, 12)}, the live generation's manifest has ${String(f.manifest.cartridges[file] || 'no such module').slice(0, 12)}`);
      }
    }
  }
  if (D.hashTruncated && !out.length) return { skip: 'the hash budget ran out before every file was read; live is not proven' };
  return out;
};
```

Dose
Run on every deploy, against the folder the deploy uploads, before and after publishing. The same comparison against the public address is GridAtlas's live-bytes job (school/GA-S6.md). A cosmic source tree has no built site, so there this vaccine reports a skip, never immune.

Status on 7 December 2026: it runs on any site that IG6's drone_fast.py publish built (pkg/IG6). It is active in production once IG6 lands, and pins pilot-live.json once GV1's seal lands (pkg/GV1).

Provenance
GRIDATLAS-WAY.md rule 1 (neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/school/), from lessons GA-S2 and GA-S6. The pylon loss is described in STATUS.md part 9, cosmic 018159d. GridAtlas's form of the same rule is pointer-verifies, plus the live-bytes job of 202608301321-verify-live.yml. Filed by lane IG4 on the owner's addendum 54 (7 December 2026).
