---
vaccine: walking-fixtures-leave-the-happy-path
generation: "202612121620"
dose: every-commit
---
Disease
A test of walking, snapping, routing or GPS recovery passes because every fixture sits exactly where the code works: positions at the midpoint of a straight segment, a 4 m accuracy that no phone in a street reports, a walker who never moves while the turn cue is checked. The suite is green and the walker on a real phone, 10 to 15 m off the path, on a curve or moving, gets "Route unavailable".

Symptom
A test file about walking, snapping, routing, recovery or GPS in which (a) every accuracy literal is 5 m or less, or (b) a turn, cue or instruction is asserted while every position literal in the file is the same point, or (c) every interpolation fraction is 0.5 and nothing in the file is placed off the line. A line `happy-path-only: <reason>` in the file records a deliberate exception.

Antibody
```js
export default ({ timing }) => {
  const T = (timing && timing.tests) || {};
  const ABOUT = /walk|snap|route|routing|recovery|gps|satnav|footpath/i;
  const files = Object.entries(T).filter(([p, t]) => ABOUT.test(p) || ABOUT.test(t.slice(0, 4000)));
  if (!files.length) return { skip: timing && timing.truncated ? 'not every test file was read' : 'no walking, snapping, routing or GPS test here' };
  const out = [];
  for (const [p, t] of files) {
    if (/happy-path-only:\s*\S/.test(t)) continue;
    const acc = [...t.matchAll(/\baccuracy\s*[:=]\s*(\d+(?:\.\d+)?)/g)].map(m => Number(m[1]));
    if (acc.length && Math.max(...acc) <= 5) out.push(`${p}: every GPS fixture has accuracy of 5 m or less (max ${Math.max(...acc)} m); phones in streets report 5 to 15 m, so add a case at 10 m or more`);
    const pts = [...t.matchAll(/\b(?:latitude|lat)\s*:\s*(-?\d+\.\d+)\s*,\s*(?:longitude|lng|lon)\s*:\s*(-?\d+\.\d+)/g)].map(m => m[1] + ',' + m[2]);
    if (/\b(turn|cue|instruction)\b/i.test(t) && /assert|expect/.test(t) && pts.length >= 2 && new Set(pts).size === 1) out.push(`${p}: a turn or cue is asserted but every position in the file is the same point; the walker never moves`);
    const fr = [...t.matchAll(/\b(?:lerp|interpolate|along|between|pointAt|mid\w*)\s*\([^)]*?,\s*(0?\.\d+|1(?:\.0+)?)\s*\)/g)].map(m => Number(m[1]));
    const OFF = /\boff(?:set|-path|\s+the\s+(?:path|line))\b|perpendicular|\bnormal\s*\(|\d+\s*m\s+(?:off|away|from\s+the\s+(?:path|line))/i;
    if (fr.length >= 2 && fr.every(f => f === 0.5) && !OFF.test(t)) out.push(`${p}: every interpolated fixture is a segment midpoint (fraction 0.5) and nothing is placed off the line; add positions near vertices, on curves and 10 m off`);
  }
  if (timing.truncated && !out.length) return { skip: 'not every test file was read; immunity is not established' };
  return out;
};
```

Dose
On every commit that adds or edits a walking, snapping, routing or GPS test. A suite must contain at least one realistic case: accuracy of 10 m or more, a position near a vertex or off the line, and a walker who moves while cues are checked.

Provenance
CC-001 / Course of Time swarm, 12 December 2026 (neural-link-between-agents SESSIONS/2026-12-12-CC001-COURSE-OF-TIME-100). W05 and W08 found the 3 m ambiguity guard rejecting 496 of 500 on-line points of one curved footpath, which every existing snap test missed because fixtures sat on straight segments; W04 found the 10 to 15 m first-fix refusal missed by tests at 4 m; the composed browser proof of PR 199 showed a turn cue only with the walker standing still. Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
