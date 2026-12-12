---
vaccine: remote-module-carries-its-hash
generation: "202612121627"
dose: every-commit
---
Disease
An app whose own files are pinned by SHA-256 loads a library from a public CDN at run time with no hash. The fingerprint lock covers everything except the code it did not write; a CDN outage, a blocked host on mobile data or a changed file reaches users unseen, and "Route unavailable" is all they see.

Symptom
A source file that imports a module from an http(s) URL (static `import ... from 'https://...'` or a dynamic import of a literal https URL) with no sha256 or integrity value on the same line.

Antibody
```js
export default ({ loops }) => {
  const S = Object.entries((loops && loops.sources) || {}).filter(([p]) => !/(^|\/)(fixtures?|__fixtures__)\//.test(p) && /\.(m?js|cjs|ts)$/.test(p) && !/\.(test|spec)\.[cm]?[jt]s$/.test(p) && !/(^|\/)tests?\//.test(p));
  if (!S.length) return { skip: 'no JavaScript sources were read' };
  const REMOTE = /\bimport\s*\(\s*['"`](https?:\/\/[^'"`]+)['"`]|\bfrom\s+['"`](https?:\/\/[^'"`]+)['"`]/g;
  const out = [];
  for (const [p, text] of S) text.split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*)/.test(line)) return;
    for (const m of line.matchAll(REMOTE)) if (!/sha256|sha384|integrity/i.test(line)) out.push(`${p}:${i + 1} loads ${m[1] || m[2]} at run time with no hash; serve a pinned copy from this repository or check its sha256 before use`);
  });
  if (loops.truncated && !out.length) return { skip: 'not every source file was read; immunity is not established' };
  return out;
};
```

Dose
On every commit. Every module the app runs is either in the repository (and so under its pins) or fetched with a recorded hash that is checked before use.

Provenance
CC-001 / Course of Time, 12 December 2026. W02 (checkpoints COMPOSITIONS.md section 5) and K01 (GUARDIAN.md appendix A): GridAtlas pins 52 of 52 local runtime modules of live 202612120208, but tools/satnav/regional/cc001-walking-pilot-*.mjs line 20 imports proj4@2.23.0 and tools/satnav/regional/cc001-parquet.mjs lines 16 and 17 import hyparquet@1.35.0 and fzstd@0.1.1 from cdn.jsdelivr.net with no hash; W03 found a failed proj4 download ends in "Route unavailable". Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
