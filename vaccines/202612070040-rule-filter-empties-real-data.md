---
vaccine: rule-filter-empties-real-data
generation: "202612070040"
dose: every-deploy
---
Disease
A filter that enforces an owner's rule is tried only on test data, then shipped on real data where it leaves nothing. WP15's "towers only where tagged overhead" was applied to GridAtlas's release files, which carry no such tags, so every pylon went (cosmic 018159d). Addendum 16 noticed at 17:01, and it shipped anyway. Healthy example: N4's filter on GridAtlas's mapped overhead points, 153 pylons at Thorpe Marsh (V2).

Symptom
In a built site whose generations carry drawn counts measured on the real release data (pilot-<id>/drawn.json, or "drawn" in manifest.json): {feature: count}, or {place or pose: {feature: count}}. Comparing each generation with the one before it in the list, a count that was above zero is now zero, and the generation's manifest gives no ruling for that feature (changes.rulings naming an owner's addendum, a relay or a ruling).

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.sites || !D.sites.length) return { skip: 'no built Drone View site in this target (run inoculate on the deploy folder)' };
  const RULING = /\baddendum\s+\d+|\bRELAY-\d+|\bruling\b/i;
  const flat = (o, pre = '') => Object.entries(o || {}).flatMap(([k, v]) => v && typeof v === 'object' ? flat(v, pre + k + '/') : typeof v === 'number' ? [[pre + k, v]] : []);
  const out = []; let any = false;
  for (const s of D.sites) {
    if (!s.index) continue;
    const at = s.root === '.' ? '' : s.root + '/';
    let prev = null, prevId = null;
    for (const g of s.index.gens || []) {
      const f = s.folders[g.id];
      if (!f || !f.drawn) continue;
      any = true;
      const now = Object.fromEntries(flat(f.drawn)), rulings = (f.manifest && f.manifest.changes.rulings) || {};
      if (prev) for (const [k, n] of Object.entries(prev)) {
        if (n > 0 && now[k] === 0) {
          const feat = k.split('/').pop(), why = rulings[k] || rulings[feat];
          if (!(why && RULING.test(String(why)))) out.push(`${at}pilot-${g.id}: ${k} drawn ${n} in ${prevId}, 0 now, with no ruling: a filter emptied real data`);
        }
      }
      prev = now; prevId = g.id;
    }
  }
  if (!any) return { skip: 'no generation here carries drawn counts (drawn.json); coming: a counts step on A2\'s headless harness at fixed places and heights, written into each generation (GV1 and ART-1)' };
  return out;
};
```

Dose
Run on every deploy folder, after the counts step. The counts come from the real release data, read by the page's own code on A2's headless harness at fixed places and heights (Abham, Thorpe Marsh and a representative corridor; 40 to 2,500 m), never from fixtures. A missing count is unknown and is not compared: only a measured zero after a measured non-zero is a finding.

Status on 7 December 2026: coming. It skips until each generation carries drawn.json. The step that writes it belongs with GV1's seal and ART-1's bench.

Provenance
Proposal 2 of H1 (school/VACCINE-PROPOSALS-H1.md, 7 December 00:05Z). STATUS.md part 9 (018159d, addendum 16 at 17:01). V2's review (153 pylons at Thorpe Marsh). Filed by IG4 on owner addendum 54, at the coordinator's request.
