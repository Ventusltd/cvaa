---
vaccine: drone-phone-proof-two-engines
generation: "202612070036"
dose: every-commit
---
Disease
Drone View is a phone app, the owner uses it on an iPhone, and every browser test ran in desktop Chromium on one two-core machine. Most suites ran at 390x844, but none ran in WebKit, the engine of every browser on an iPhone, and none in Chromium with touch at phone size on the same commit. A change that breaks in Safari passed every check.

Symptom
In a tree that holds Drone View:
- no workflow runs Drone View's browser tests (a workflow that names tools/explore/theme or test_pilot together with pytest or playwright);
- or none of the workflows that do names both chromium and webkit, and a phone size (360x800, 390x844, 430x932, or an iPhone or Pixel device).

Antibody
```js
export default ({ droneView, workflows }) => {
  if (!droneView || !droneView.tree) return { skip: 'no Drone View in this tree' };
  const DV = /tools\/explore\/theme|test_pilot|drone[-_ ]view/i, RUN = /\b(pytest|playwright)\b/;
  const runs = (workflows || []).filter(w => DV.test(w.text) && RUN.test(w.text) && /\bplaywright\b|\bchromium\b|\bwebkit\b/i.test(w.text));
  if (!runs.length) return ['no workflow runs Drone View\'s browser tests: a phone change is proven nowhere outside the build machine (GRIDATLAS-WAY rule 6)'];
  const ok = runs.filter(w => /\bwebkit\b/i.test(w.text) && /\bchromium\b/i.test(w.text) && /\b(360\s*[x,]\s*800|390\s*[x,]\s*844|430\s*[x,]\s*932)\b|iPhone|Pixel/i.test(w.text));
  if (ok.length) return [];
  return runs.map(w => `.github/workflows/${w.file} runs Drone View in a browser but not in both WebKit and Chromium at a phone size`);
};
```

Dose
Run on every commit. This reads workflow text. Whether the run passed is the workflow's own result. Rule 6 also asks for bounded waits (the vaccine browser-tests-wait-on-condition), and for a control showing the old build fails the new check, which the workflow must record.

Status on 7 December 2026: it runs tonight. It is red on cosmic main d60192d: ci-chess.yml's Playwright job does not run Drone View. It turns green with IG5's drone-view-browser workflow (pkg/IG5: mobile Chromium and WebKit on the same commit).

Provenance
GRIDATLAS-WAY.md rule 6, from lesson GA-S14 (GridAtlas's tests/ and its WebKit probes). GRIDATLAS-SCHOOL addition of 23:50Z: 360x800, 390x844 and 430x932, Chromium and WebKit. ops/RULES.md suite timings (Chromium only). Filed by IG4 on owner addendum 54.
