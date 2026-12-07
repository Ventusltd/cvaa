---
vaccine: drone-labels-stay
generation: "202612070042"
dose: every-deploy
---
Disease
Labels go missing as the model changes: names, voltages, and the honesty words that say what is measured, what is LiDAR-derived and what is procedural or estimated. When a label goes, the picture claims more than the data supports, or says nothing at all. Owner addendum 59 asks that labels stay. Unknown is never zero, and an estimate is labelled as one.

Symptom
- In a built site, a generation's drawn counts (drawn.json, or "drawn" in manifest.json) show a feature whose name contains "label" go from above zero in the generation before to zero, and its manifest gives no ruling for it. The ruling must name an owner's addendum, a relay or a ruling, in changes.rulings.
- In a tree that holds Drone View, one of the last 200 commits to the Drone View modules (tools/explore/theme/pilot*.js, *engine*.mjs) removes 25 or more code lines that make or place a label (label, caption, fillText, the words measured, LiDAR-derived, procedural, estimated) and at least 15 more than it adds.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D) return { skip: 'not a Drone View tree or site' };
  const RULING = /\baddendum\s+\d+|\bRELAY-\d+|\bruling\b/i;
  const flat = (o, pre = '') => Object.entries(o || {}).flatMap(([k, v]) => v && typeof v === 'object' ? flat(v, pre + k + '/') : typeof v === 'number' ? [[pre + k, v]] : []);
  const out = []; let counted = false;
  for (const s of D.sites || []) {
    if (!s.index) continue;
    const at = s.root === '.' ? '' : s.root + '/';
    let prev = null, prevId = null;
    for (const g of s.index.gens || []) {
      const f = s.folders[g.id];
      if (!f || !f.drawn) continue;
      const now = Object.fromEntries(flat(f.drawn).filter(([k]) => /label/i.test(k)));
      if (!Object.keys(now).length) continue;
      counted = true;
      const rulings = (f.manifest && f.manifest.changes.rulings) || {};
      if (prev) for (const [k, n] of Object.entries(prev)) if (n > 0 && now[k] === 0) {
        const why = rulings[k] || rulings[k.split('/').pop()];
        if (!(why && RULING.test(String(why)))) out.push(`${at}pilot-${g.id}: ${k} drawn ${n} in ${prevId}, 0 now, with no ruling: labels went`);
      }
      prev = now; prevId = g.id;
    }
  }
  for (const h of D.labelHistory || []) out.push(`${h.sha.slice(0, 7)} removes ${h.removed - h.added} label lines net (${h.removed} out, ${h.added} in) from the Drone View modules: ${String(h.subject).slice(0, 90)}`);
  if (!D.tree && !counted) return { skip: 'no generation here carries label counts (drawn.json); coming: TF20\'s label counts and TF8\'s sheets' };
  return out;
};
```

Dose
Run on every commit and every deploy folder. The history count is the floor and the drawn counts are the measure. Whether every label is still legible over imagery is a picture question for TF8's sheets and the contrast tests. A label removed by the owner's decision is named in the generation's manifest rulings.

Status on 7 December 2026: the history check runs tonight. The counts are coming with TF20's label counts and TF8's sheets, written into drawn.json.

Provenance
Owner addendum 59 (orders/VR-1.md, lane TF20 labels: "measured, LiDAR-derived and procedural are clear everywhere; unknown is never zero"). GRIDATLAS-WAY.md rules 5 and 9. The preservation letter of 6 December 2026 ("label estimated geometry"). Filed by IG4 on the coordinator's order of 7 December 2026.
