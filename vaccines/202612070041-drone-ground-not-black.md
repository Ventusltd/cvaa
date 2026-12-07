---
vaccine: drone-ground-not-black
generation: "202612070041"
dose: every-deploy
---
Disease
Drone View showed a black picture where the ground should be. The governor resized the canvas at the start of a frame, so the frame drew nothing (ART-1, 6 December 2026). A tile host that fails leaves the ground black when nothing stands in for it. The owner's model, the grid over the satellite picture and the terrain, is worth nothing on a black screen (owner addendum 59, orders/VR-1.md: "no black frames").

Symptom
- In a built site, a generation's measured picture statistics at fixed places and heights show the ground as black. The statistics sit in pilot-<id>/drawn.json under "ground", as {pose: {dark_fraction}} or {pose: {mean_luma}}. A dark_fraction of 0.6 or more, or a mean_luma below 0.04 (0 to 1), counts as black, and so does a pose that was lit in the generation before and is dark now. A missing value is unknown and is not compared.
- In a tree that holds Drone View, no test under tools/explore/theme checks that the ground is not black. Such a test says "never black", "not black", "black frame", "black picture" or "black ground", or measures dark_fraction or mean luminance.

Antibody
```js
export default ({ droneView, timing }) => {
  const D = droneView;
  if (!D) return { skip: 'not a Drone View tree or site' };
  const out = [];
  const dark = v => v && typeof v === 'object' && ((typeof v.dark_fraction === 'number' && v.dark_fraction >= 0.6) || (typeof v.mean_luma === 'number' && v.mean_luma < 0.04));
  const lit = v => v && typeof v === 'object' && ((typeof v.dark_fraction === 'number' && v.dark_fraction < 0.6) || (typeof v.mean_luma === 'number' && v.mean_luma >= 0.04));
  let measured = false;
  for (const s of D.sites || []) {
    if (!s.index) continue;
    const at = s.root === '.' ? '' : s.root + '/';
    let prev = null, prevId = null;
    for (const g of s.index.gens || []) {
      const f = s.folders[g.id], ground = f && f.drawn && f.drawn.ground;
      if (!ground || typeof ground !== 'object') continue;
      measured = true;
      for (const [pose, v] of Object.entries(ground)) {
        if (dark(v)) out.push(`${at}pilot-${g.id}: the ground is black at ${pose} (${JSON.stringify(v).slice(0, 80)})${prev && lit(prev[pose]) ? `; it was lit in ${prevId}` : ''}`);
      }
      prev = ground; prevId = g.id;
    }
  }
  if (D.tree) {
    const tests = (timing && timing.tests) || {};
    const GUARD = /never\s+black|not\s+black|black\s+(?:frame|picture|screen|ground)|dark[_ ]?fraction|mean[_ ]?lum/i;
    const has = Object.entries(tests).some(([p, t]) => p.startsWith('tools/explore/theme/') && GUARD.test(t));
    if (!has) {
      if (timing && timing.truncated) return out.length ? out : { skip: 'not every test file was read; cannot say no black-ground check exists' };
      out.push('no test under tools/explore/theme checks that the ground is not black (a black frame, a failed tile host): the model can go dark unseen');
    }
  }
  if (!D.tree && !measured) return { skip: 'no generation here carries ground picture statistics (drawn.json "ground"); coming: TF8\'s picture sheets and ART-1\'s gate write them' };
  return out;
};
```

Dose
Run on every commit (the tree check) and on every deploy folder (the measured check). The measured statistics come from fixed-pose picture sheets: TF8 at 20 sites, ART-1's picture gate. They are the proof. The tree check is the floor: that a test exists which would see the disease. Whether it passed is the test's own result, in ci.sh and the browser workflow.

Status on 7 December 2026: the tree check runs tonight. On train/5-pre, test_pilot_tiles.py ("never black") holds it. The measured check is coming with TF8's sheets and ART-1's gate (pkg/ART-1), written into each generation's drawn.json.

Provenance
Owner addendum 59 (orders/VR-1.md, lanes TF1 "no black frames" and TF8 picture sheets). ART-1's commit 1cb2c87 ("the governor's resize at a frame start (the black picture)"). B06's test_pilot_tiles.py ("Imagery offline" credit, never black). Filed by IG4 on the coordinator's order of 7 December 2026 to aim the vaccines at preserving the model.
