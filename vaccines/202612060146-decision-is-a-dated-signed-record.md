---
vaccine: decision-is-a-dated-signed-record
generation: "202612060146"
dose: every-commit
---
Disease
An owner decision exists only in chat or in an untracked file. The next session cannot tell when it was made, who made it or where to read it, so it is re-asked or silently reversed.

Symptom
A decision row (`| D<n> | ...`) in SESSIONS/<session>/CONTINUITY.md or DECISIONS.md with no date or time, or whose record is marked UNTRACKED. On 5 December 2026 the licence decision D5 (21:06) was recorded only in an untracked file.

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/(CONTINUITY|DECISIONS)\.md$/.test(p));
  if (!S.length) return { skip: 'no SESSIONS/<session>/CONTINUITY.md or DECISIONS.md here' };
  const out = [];
  for (const [p, text] of S) text.split('\n').forEach((line, i) => {
    const m = line.match(/^\|\s*(D\d+)\s*\|/);
    if (!m) return;
    if (/\bUNTRACKED\b/.test(line)) out.push(`${p}:${i + 1} ${m[1]} is recorded in an UNTRACKED path; commit the record or cite a comment id`);
    if (!/\b\d{1,2}:\d{2}\b|\b\d{4}-\d{2}-\d{2}\b|\bstanding\b/i.test(line)) out.push(`${p}:${i + 1} ${m[1]} has no date or time`);
  });
  return out;
};
```

Dose
On every commit to a SESSIONS folder. Each decision row carries when, who decided (not who wrote it down), and a committed path or comment id. A standing rule may say "standing" instead of a time. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V3 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules on-ledger-commits (work without a scope file breaks the ledger) and promotion-authority-separated (a named principal).
