---
vaccine: model-provenance-tag
generation: "202612070045"
dose: every-commit
---
Disease
Once LiDAR starts setting the procedural pylons' heights and the substation massing (VR-1 part B), each part of the model has to say what it is: measured, derived from measurement, estimated, or procedural. Each tool names it its own way ("real", "lidar", "survey", "guess"), the words on screen drift from the tags in the code, and an estimate ends up shown as a measurement.

Symptom
A provenance tag in the model's JavaScript (`prov: '<word>'` or `provenance: '<word>'`) whose word is not one of measured, derived, estimated, procedural. The model's code is a file named for a model part (engine, lidar, pylon, ground, terrain, model, massing, substation, farm, walk), or a line naming one. A compass's heading source, for example, is not the model. In a folder of dated releases, only the newest dated folder under each parent is read.

Antibody
```js
export default ({ modelLines }) => {
  const OK = new Set(['measured', 'derived', 'estimated', 'procedural']);
  const TAG = /\bprov(?:enance)?\s*[:=]\s*['"]([^'"]*)['"]/g;
  // model code only: a file named for a model part, or a line that names one (a compass's heading source is not the model)
  const MODEL_FILE = /(engine|lidar|pylon|ground|terrain|model|mass|substation|farm|walk)[^/]*$/i, MODEL_LINE = /\b(pylons?|towers?|substations?|ground|terrain|lidar|mesh|massing|conductors?)\b/i;
  const lines = ((modelLines && modelLines.lines) || []).filter(x => /\bprov(?:enance)?\s*[:=]\s*['"]/.test(x.text) && (MODEL_FILE.test(x.path) || MODEL_LINE.test(x.text)));
  if (!lines.length) return { skip: 'no provenance tags in this code yet (coming with ENGINE-1 and LIDAR-1, VR-1 part B)' };
  const newest = {};
  for (const x of lines) { const m = x.path.match(/^(.*?\/)(\d{12})\//); if (m && !(newest[m[1]] > m[2])) newest[m[1]] = m[2]; }
  const out = [];
  for (const { path, line, text } of lines) {
    const m = path.match(/^(.*?\/)(\d{12})\//);
    if (m && m[2] !== newest[m[1]]) continue;
    for (const t of text.matchAll(TAG)) if (!OK.has(t[1].toLowerCase())) out.push(`${path}:${line} tags provenance "${t[1]}"; use one of measured, derived, estimated, procedural, and the same word on screen`);
  }
  return out;
};
```

Dose
Run on every commit. The vocabulary is TF20's contract: measured (a survey or LiDAR return), derived (computed from measurements), estimated (inferred, with a stated basis), procedural (drawn from rules where nothing is measured). On screen, "derived" may read "LiDAR-derived". That every model block carries a tag, and that the words on screen match it, is TF20's test once ENGINE-1 has labels. This vaccine keeps the words from drifting meanwhile.

Status on 7 December 2026: it runs tonight. Grid Explorer's newest build tags measured, estimated and derived (mod/lidar-stream.js, mod/farm-assess.js). ENGINE-1's facade has no tags yet.

Provenance
TF20's proposal 4 to IG4 (7 December 2026; SW/context/honesty-and-tone.md). VR-1 part B ("the label says which is which (measured, LiDAR-derived, procedural)"). The owner's preservation letter ("label estimated geometry"). Filed by IG4. TF20's proposal 3 (no-return-nudge) is held until the coordinator rules on its word list.
