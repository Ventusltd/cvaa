---
vaccine: pylon-positions-said-estimated
generation: "202612070047"
dose: every-commit
---
Disease
Drone View stands its lattice pylons at the mapped points of overhead lines. A mapped point is usually a pylon, but the data does not tag it as one, and nothing was surveyed. A pylon drawn without saying so claims a survey that was never made. The words were added in 4c (06ccdf2). Train 5's candidate lacked them, so a train-5 release would have taken them out again (TF20, 7 December 2026).

Symptom
In a tree that holds the pylon module tools/explore/theme/pilot-pylons.js, any of its LABEL, its NOTE and the layer's title does not say the pylons stand at estimated positions.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.tree) return { skip: 'no Drone View in this tree' };
  const p = D.pylons || {};
  if (!p.present) return { skip: 'no pylon module in this tree (drone-pylon-art-preserved reports that)' };
  const e = p.estimated || {}, M = 'tools/explore/theme/pilot-pylons.js', out = [];
  if (!e.label) out.push(`${M}: LABEL does not say the pylons stand at estimated positions`);
  if (!e.note) out.push(`${M}: NOTE does not say the pylons stand at estimated positions`);
  if (!e.title) out.push(`${M}: the layer title does not say the pylons stand at estimated positions`);
  return out;
};
```

Dose
Run on every commit. The words are checked in the source. That they are shown with the pylons is TF20's headless test (test_model_labels.mjs section 2, pkg/TF20-2 7eb2084).

Status on 7 December 2026: it runs tonight. It is immune on train/4c-pre, pkg/ART-1 and pkg/ENGINE-1, and red on train/5-pre 42d85f6 (it lacks 06ccdf2).

Provenance
TF20's proposal 5 to IG4 (7 December 2026; SW/context/honesty-and-tone.md). The preservation letter of 6 December 2026 ("overhead-line vertices are not surveyed pylon positions, so label estimated geometry"). VR-1 part B (honesty labels). Filed by IG4. TF20's proposal 6 (REPD capacity 0 read as not stated) is not a vaccine: whether a 0 in the data means "not stated" is a fact about the data that a check of code cannot see. unknown-never-zero-in-code catches the coercion, and TF20's test_repd_zero_not_stated.mjs the behaviour.
