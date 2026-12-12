---
vaccine: retry-budget-restored-on-success
generation: "202612121622"
dose: every-commit
---
Disease
A retry budget counts every request, including the ones that succeeded, and is only reset when a new journey starts. Each screen lock, app switch or confirmed deviation spends one attempt; the fourth reroute in one ordinary walk shows "retry budget exhausted" with a good GPS fix and a working provider.

Symptom
A source file that counts attempts (`attempts++` or `attempts += 1`) against a maximum (`maxAttempts` or `MAX_ATTEMPTS`) and resets the count (`attempts = 0`, not a declaration) in only one place.

Antibody
```js
export default ({ loops }) => {
  const S = Object.entries((loops && loops.sources) || {}).filter(([p]) => !/(^|\/)(fixtures?|__fixtures__)\//.test(p) && /\.(m?js|cjs|ts|py)$/.test(p) && !/(^|\/)([^/]*\.(test|spec)\.[cm]?[jt]s|test_[^/]*\.py)$/.test(p));
  if (!S.length) return { skip: 'no sources were read' };
  const out = [];
  for (const [p, text] of S) {
    if (!/\bmax_?attempts\b/i.test(text)) continue;
    const inc = [...text.matchAll(/\b(\w*attempts)\s*(?:\+\+|\+=\s*1\b)/gi)].map(m => m[1]);
    for (const name of new Set(inc)) {
      const reset = text.split('\n').filter(l => new RegExp('(^|[^\\w.])' + name + '\\s*=\\s*0\\b').test(l) && !new RegExp('\\b(let|var|const)\\s+(?:[\\w$]+\\s*=\\s*[^,;]+,\\s*)*' + name + '\\s*=\\s*0').test(l)).length;
      if (reset < 2) out.push(`${p}: ${name} is counted against a maximum but reset in ${reset} place(s); reset it when a request succeeds, so the budget counts failures since the last success`);
    }
  }
  if (loops.truncated && !out.length) return { skip: 'not every source file was read; immunity is not established' };
  return out;
};
```

Dose
On every commit. A retry budget is restored by success: the count means failures since the last accepted result, and a test asserts that N successful requests followed by one more still route.

Provenance
CC-001 / Course of Time, 12 December 2026. G03 proved in node that GridAtlas tools/satnav/line/orient16-recovery-safe-rn16.mjs (candidate 26ebdf46) resets `attempts` only in setJourney (line 31): regression orient16-recovery-safe-g03.test.mjs fails on rn16 with "walking resume 3 requests a route, 3 !== 4"; fixed in the derivative orient16-recovery-safe-g03.mjs (`attempts=0` on an accepted route), local generation 202612121552, not pushed. Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
