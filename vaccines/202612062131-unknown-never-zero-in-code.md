---
vaccine: unknown-never-zero-in-code
generation: "202612062131"
dose: every-commit
---
Disease
Code turns a missing measurement into the number 0 and goes on as if 0 had been measured. A project with no stated capacity reads "0 MW", a line with no voltage falls into the lowest class and is drawn as 33 kV, unknown ground becomes sea level, a pin of unknown size is drawn as the smallest. The reader cannot tell a measured zero from a value nobody has.

Symptom
A line of JavaScript where a voltage, capacity, MW, MVA, radius, size, ground or elevation value is coerced to a number with a fallback of 0: `+kv || 0`, `+r.capacity_mw || 0`, `Number(x.voltage) || 0`, `parseFloat(p.capacity) || 0`, `o.kv || 0`, `+el.getAttribute('data-kv') || 0`. Frozen release copies (a `releases/`, `v/`, `editions/`, `versions/` or `ARCHIVE/` folder named by a 12-digit generation), tests and fixtures are not read. A line that carries `unknown-ok:` and a reason (a filter threshold where 0 means "all", say) is accepted.

Antibody
```js
export default ({ loops }) => {
  const src = (loops && loops.sources) || {};
  const files = Object.keys(src).filter(p => /\.(m?js|cjs|ts)$/.test(p)
    && !/(^|\/)(test_[^/]*|[^/]*\.test\.[^/]*|tests?\/|fixtures?\/)|\.min\.js$/.test(p)
    && !/(^|\/)(releases|v|editions|versions|ARCHIVE)\/\d{12}/.test(p));
  if (!files.length) return { skip: 'no JavaScript sources in the snapshot' };
  const MEASURE = '(?:kv|kV|volt\\w*|mw|MW|mva|MVA|capacity\\w*|radius\\w*|ground|elev\\w*|size)';
  const STRONG = '(?:kv|kV|volt\\w*|mw|MW|mva|MVA|capacity\\w*|ground|elev\\w*)';
  const FALLBACK = '\\s*\\|\\|\\s*0(?![.\\dxX])';
  const COERCE = [
    new RegExp('(?:^|[^\\w)\\]+])\\+\\s*(?:[\\w$]+(?:\\.|\\[[\'"]?))*' + MEASURE + '\\b[\'"\\]]*(?:\\([^()]*\\))?' + FALLBACK),
    new RegExp('\\b(?:Number|parseFloat|parseInt)\\(\\s*(?:[\\w$]+\\.)*' + MEASURE + '\\b[^()]*\\)' + FALLBACK),
    new RegExp('\\.' + STRONG + '\\b' + FALLBACK),
    new RegExp('getAttribute\\([\'"][\\w-]*(?:kv|mw|volt|capacity|radius|size)[\\w-]*[\'"]\\)' + FALLBACK, 'i'),
  ];
  const out = [];
  for (const p of files.sort()) src[p].split('\n').forEach((line, i) => {
    if (/unknown-ok:\s*\S/.test(line)) return;
    const code = line.replace(/(^|\s)\/\/.*$/, '');
    if (COERCE.some(re => re.test(code)))
      out.push(`${p}:${i + 1} turns a missing measurement into 0 (${code.trim().slice(0, 90)}); keep it unknown (null or NaN), draw and say "not stated", or mark the line unknown-ok: <why 0 is true>`);
  });
  if (!out.length && loops.truncated) return { skip: 'the source budget ran out before every file was read; no verdict' };
  return out;
};
```

Dose
On every commit. Existing cases are counted down, not waived: a repository that subscribes runs `node inoculate.mjs <repo> --baseline-write` once, which records today's count in its cvaa.json with a 30-day expiry; the count can only fall, and a new case fails at once. Cosmic origin/main d60192d had 11 on 6 December 2026, all in tools/explore/theme: pilot-lines3d.js:74 cls and pilot-darkfx.js:57 kvCls and pilot-dark.js:64 and pilot-highway.js:48 clsOf (a missing voltage becomes the lowest class), pilot-dark.js:330, pilot-darkfx.js:80 and :370, pilot-graph.js:166 and :236, pilot-lightning.js:839, pilot-modes.js:147. GridAtlas main had 91 outside frozen releases. The cure is in the code: a class function returns null for no voltage and the drawing says "voltage unknown"; a total sums only stated values and says how many were not stated. Not caught, and left to review or to a data check: a 0 that is already in the data (the REPD registry file gives 0.0 MW where the register is blank, so Drone View's card read "0 MW" and its pins under 5 MW, which include the projects of unknown size, were cut from 2,500 m up), and an unknown that reaches 0 another way, such as `m === m ? f(m) : 0` or a NaN fed to Math.max.

Provenance
Drone View (cosmic tools/explore/theme): 1,126 of 11,329 REPD project pins read "0 MW" because pilot-repd.js kept the registry's 0.0 as a number, and a missing voltage became the 33 kV class in pilot-lines3d.js cls and pilot-darkfx.js kvCls (neural-link SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/INDEX.md entries 34, 43, 47; V4's review finding 1, rule H13 failing on base/3). The owner's standing ruling: unknown, never zero. The records twin of this vaccine is unknown-never-zero-in-records (202612060153). Disease 7 of reports/VACCINES-1000.md; filed by lane C4 of orders/VACCINE-5.md on the owner's instruction of 21:11Z, 6 December 2026.
