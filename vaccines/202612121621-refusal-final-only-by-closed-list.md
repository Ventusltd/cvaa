---
vaccine: refusal-final-only-by-closed-list
generation: "202612121621"
dose: every-commit
---
Disease
A recovery loop treats every refusal from a provider as final for the whole journey. A refusal that depends on where the walker is now (first fix 12 m from the path, an ambiguous snap) latches "Route unavailable" for the rest of the walk, although the next fix would route.

Symptom
A line of code that tests a provider result for `terminal` (`result.terminal === true`, `r?.terminal`) and sets its own `terminal = true` on the same line without naming which reasons are final (no `reason` on that line).

Antibody
```js
export default ({ loops }) => {
  const S = Object.entries((loops && loops.sources) || {}).filter(([p]) => !/(^|\/)(fixtures?|__fixtures__)\//.test(p) && /\.(m?js|cjs|ts)$/.test(p) && !/(^|\/)[^/]*\.(test|spec)\.[cm]?[jt]s$/.test(p));
  if (!S.length) return { skip: 'no JavaScript sources were read' };
  const CHECK = /\.\s*terminal\s*(?:===?\s*true\b|\))|\?\.\s*terminal\b/;
  const LATCH = /\bterminal\s*=\s*true\b/;
  const out = [];
  for (const [p, text] of S) text.split('\n').forEach((line, i) => {
    if (CHECK.test(line) && LATCH.test(line) && !/\breason\b/.test(line)) out.push(`${p}:${i + 1} latches every provider refusal as final for the journey; name the final reasons in a closed list and retry the others within the retry budget`);
  });
  if (loops.truncated && !out.length) return { skip: 'not every source file was read; immunity is not established' };
  return out;
};
```

Dose
On every commit. A refusal is final for a journey only when its reason is on a written, closed list (an allow-list, never a pattern such as /^origin-/). Every other refusal is retried within the existing budget.

Provenance
CC-001 / Course of Time, 12 December 2026. W04 proved in node (test 34d) that GridAtlas tools/satnav/line/orient16-recovery-safe-rn16.mjs line 75 (`if(result?.terminal===true){terminal=true;...}`, candidate 26ebdf46) latched 'origin-no-eligible-segment-within-10m' for the whole walk. G08 accepted the fix and asked for a closed list instead of a regex; G03 built it as orient16-recovery-safe-g03w04.mjs line 76 (local branch engineering/cc001-cot-walking 4860451, not pushed). Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
