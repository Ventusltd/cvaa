---
vaccine: each-failure-names-its-cause
generation: "202612121624"
dose: every-commit
---
Disease
Several different failures end in the same words on screen. A library download that failed, a road manifest that did not arrive, a place outside coverage, a snap refusal and a stale origin all show "Route unavailable", so neither the user nor the next engineer can tell which one happened, and nobody can say whether waiting, moving or reloading would help.

Symptom
One source file sets the same failure status (a word containing unavailable, failed or error) from three or more places through a call with that status as its only argument (`clearRoute('unavailable')`, `invalidate('unavailable')`, `setStatus('failed')`), so no cause travels with it.

Antibody
```js
export default ({ loops }) => {
  const S = Object.entries((loops && loops.sources) || {}).filter(([p]) => !/(^|\/)(fixtures?|__fixtures__)\//.test(p) && /\.(m?js|cjs|ts)$/.test(p) && !/\.(test|spec)\.[cm]?[jt]s$/.test(p));
  if (!S.length) return { skip: 'no JavaScript sources were read' };
  const CALL = /\b(\w+)\(\s*['"]([a-z-]*(?:unavailable|failed|error)[a-z-]*)['"]\s*\)/g;
  const out = [];
  for (const [p, text] of S) {
    const sites = {};
    text.split('\n').forEach((line, i) => { for (const m of line.matchAll(CALL)) { if (/^(?:console|log|warn|throw|Error|test|it|describe|assert)$/.test(m[1])) continue; (sites[m[2]] ||= []).push(i + 1); } });
    for (const [status, lines] of Object.entries(sites)) if (lines.length >= 3) out.push(`${p}: '${status}' is set from ${lines.length} places (lines ${lines.slice(0, 8).join(', ')}) with no cause; pass the cause and show it, so each failure says why`);
  }
  if (loops.truncated && !out.length) return { skip: 'not every source file was read; immunity is not established' };
  return out;
};
```

Dose
On every commit of user-facing code. Every failure path passes its cause with its status, and the visible message names the cause (no connection to the map data, outside mapped area, not on a mapped path yet, try again).

Provenance
CC-001 / Course of Time, 12 December 2026. W03 (TRACE-START) found five causes ending in the same "Route unavailable"; W07's test cc001-cot-W07-unavailable-cause.test.mjs fails on candidate 26ebdf46 ("snapshot gives no cause"). GridAtlas atlas/modules/202612121038-satnav-start-walk.js calls clearRoute('unavailable') at lines 179, 184, 187 and 196. Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
