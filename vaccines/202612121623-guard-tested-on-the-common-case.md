---
vaccine: guard-tested-on-the-common-case
generation: "202612121623"
dose: every-commit
---
Disease
A safety guard that refuses input (an "ambiguous" snap, a "too close" check, a blocked barrier) is tested only on the rare case it was written for, so nobody notices that it also refuses the ordinary case. A 3 m ambiguity guard meant for junctions rejected walkers standing on a footpath near any of its shape points: 126 of 160 refused walks in one city.

Symptom
A source file returns a refusal reason whose name says it guards something (contains ambiguous, reject, refuse, too-close, blocked or barrier), and no test file names that reason on a line marked `common-case: <reason>`: the test that shows the guard staying silent on the ordinary input it will meet most often.

Antibody
```js
export default ({ loops, timing }) => {
  const S = Object.entries((loops && loops.sources) || {}).filter(([p]) => !/(^|\/)(fixtures?|__fixtures__)\//.test(p) && /\.(m?js|cjs|ts)$/.test(p) && !/\.(test|spec)\.[cm]?[jt]s$/.test(p) && !/(^|\/)tests?\//.test(p));
  const T = Object.values((timing && timing.tests) || {}).join('\n');
  if (!S.length) return { skip: 'no JavaScript sources were read' };
  const REASON = /\breason\s*:\s*['"`]([a-z0-9-]*(?:ambiguous|reject|refus|too-close|blocked|barrier)[a-z0-9-]*)['"`]/g;
  const out = [];
  const seen = new Set();
  for (const [p, text] of S) for (const m of text.matchAll(REASON)) {
    const r = m[1];
    if (seen.has(p + r)) continue;
    seen.add(p + r);
    const marked = new RegExp('common-case:\\s*' + r.replace(/[-]/g, '\\-') + '\\b').test(T);
    if (!marked) out.push(`${p}: refusal '${r}' has no test marked "common-case: ${r}" showing it stays silent on the ordinary input (for a snap guard: on the path, near a shape point, at 10 m accuracy)`);
  }
  if (((loops && loops.truncated) || (timing && timing.truncated)) && !out.length) return { skip: 'not every source or test file was read; immunity is not established' };
  return out;
};
```

Dose
On every commit that adds or changes a guard. Each refusal reason has at least one test, marked `common-case: <reason>`, that feeds the most frequent real input and asserts the guard does not fire. The marker is a promise the reviewer checks; the antibody checks only that it exists.

Provenance
CC-001 / Course of Time, 12 December 2026. W05 (496 of 500 on-line points of a curved footpath rejected), W08 (5 of 5 points 1.5 to 5 m from a shape node rejected) and W10 (126 of 160 refused pairs of 210 seeded Oxford walks) traced GridAtlas tools/satnav/regional/cc001-walking-segment-snap.mjs lines 23 to 31 (candidate 26ebdf46): the clamped vertex of the neighbouring segment of the same way becomes a second candidate within 3 m, so 'ambiguous-segment-snap' fires. Its tests covered only the junction case. Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
