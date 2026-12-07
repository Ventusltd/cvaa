---
vaccine: terrain-unknown-never-zero
generation: "202612070043"
dose: every-commit
---
Disease
A walk or a flight reads the ground height. Where the terrain is not loaded or not known, the code puts 0 in its place, so the model stands on sea level and says so. Grid Explorer's walk read "ground 0.0 m" when the terrain was unknown: energy-transition-simulator/202612062324/mod/walk-fps.js line 52, map.queryTerrainElevation ? ... : 0 and (g == null ? 0 : g). In Drone View, pilot-pylons.js stands pylons on P.ground(lat, lon) || 0. The existing vaccine unknown-never-zero-in-code catches `+x || 0` on a named measurement, but not these forms on a ground reading.

Symptom
A line of JavaScript that reads the ground or the terrain height and, on the same line, falls back to 0. The readers are queryTerrainElevation, getElevation, elevationAt, groundAt, terrainAt, heightAt, P.ground and PILOT.ground. The fallbacks are `?? 0`, `|| 0`, `cond ? read : 0`, `x == null ? 0 : x`, and `isNaN(x) ? 0`. Two exceptions:
- In a folder of dated releases, only the newest dated folder under each parent is read. The older ones are published and frozen, and a new dated release is the fix.
- A line marked `unknown-ok: <why 0 is true>` is skipped.
- Test files and the headless harness are not read: a test computes an expectation; the product is what is checked.

Antibody
```js
export default ({ modelLines }) => {
  const all = (modelLines && modelLines.lines) || [];
  const CALL = /queryTerrainElevation|getElevation|elevationAt|groundAt|terrainAt|heightAt|\b(?:P|PILOT)\.ground\b/;
  const Z = '0(?![.\\dxX])';
  const ZERO = new RegExp(`\\?\\?\\s*${Z}|\\|\\|\\s*${Z}|\\?[^:;]*:\\s*${Z}\\s*[;),}]|(?:==|===)\\s*(?:null|undefined)\\s*\\?\\s*${Z}|isNaN\\([^)]*\\)\\s*\\?\\s*${Z}`);
  const TEST = /(^|\/)(test_[^/]*|[^/]*[._]test\.[^/]*|[^/]*\.spec\.[^/]*|tests?\/|fixtures?\/|headless\/)/;   // a test computes an expectation; the product is what is checked
  const lines = all.filter(x => CALL.test(x.text) && !TEST.test(x.path));
  if (!lines.length) return { skip: modelLines && modelLines.truncated ? 'not every source was read; no verdict' : 'no code here reads the ground or the terrain height' };
  const newest = {};
  for (const x of lines) { const m = x.path.match(/^(.*?\/)(\d{12})\//); if (m && !(newest[m[1]] > m[2])) newest[m[1]] = m[2]; }
  const out = [];
  for (const { path, line, text } of lines) {
    const m = path.match(/^(.*?\/)(\d{12})\//);
    if (m && m[2] !== newest[m[1]]) continue;
    if (/unknown-ok:\s*\S/.test(text)) continue;
    const code = text.replace(/(^|\s)\/\/.*$/, '');
    if (CALL.test(code) && ZERO.test(code)) out.push(`${path}:${line} reads the ground and puts 0 where it is unknown (${code.trim().slice(0, 100)}); keep it unknown (null), say "ground unknown", or mark the line unknown-ok: <why 0 is true>`);
  }
  if (!out.length && modelLines.truncated) return { skip: 'not every source was read; no verdict' };
  return out;
};
```

Dose
Run on every commit. Each finding is a line to read. Over the sea, 0 can be true: say so on the line (unknown-ok). Elsewhere, unknown terrain stays unknown. The walk holds its last known ground or stops, and the readout says "ground unknown", never "0.0 m".

Status on 7 December 2026: it runs tonight. TF20's fix for the walk, with its test, is in /tmp/vk/build/TF20/ge1/, for a new dated Grid Explorer build.

Provenance
TF20's proposal 1 to IG4 (7 December 2026, VR-1 part B; SW/context/honesty-and-tone.md): Grid Explorer's walk at energy-transition-simulator/202612062324/mod/walk-fps.js:52. The owner's standing rule "unknown is never zero" (GRIDATLAS-WAY.md rule 9). Sibling of unknown-never-zero-in-code (C4, cvaa#10). Filed by IG4.
