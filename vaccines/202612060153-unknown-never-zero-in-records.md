---
vaccine: unknown-never-zero-in-records
generation: "202612060153"
dose: every-commit
---
Disease
A record shows a missing measurement as 0 or "none". The reader cannot tell a counted zero from a count that was never taken.

Symptom
A line in SESSIONS/<session>/CONTINUITY.md, DECISIONS.md or RELAY-LOG.md that gives a zero or "none" count of files, messages, comments, findings, errors, commits or agents with no source beside it (a commit, run id, URL, path, "measured") and not marked UNVERIFIED.

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/(CONTINUITY|DECISIONS|RELAY-LOG)\.md$/.test(p));
  if (!S.length) return { skip: 'no SESSIONS/<session>/CONTINUITY.md, DECISIONS.md or RELAY-LOG.md here' };
  const ZERO = /\b(?:0|zero|no|none)\s+(?:new\s+)?(?:files?|messages?|comments?|findings?|errors?|commits?|agents?|items?|failures?)\b/i;
  const SOURCE = /\b[0-9a-f]{7,40}\b|\brun\s+\d{8,}\b|https?:\/\/|[\w.-]+\/[\w.-]+|\bmeasured\b|\bUNVERIFIED\b/;
  const out = [];
  for (const [p, text] of S) text.split('\n').forEach((line, i) => {
    if (ZERO.test(line) && !SOURCE.test(line)) out.push(`${p}:${i + 1} records a zero or none count with no source; give the source or write UNVERIFIED`);
  });
  return out;
};
```

Dose
On every commit to a SESSIONS folder. Every count is a number with its source, or the word UNVERIFIED. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V10 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules dead-ends-explained (say what is unknown) and grid-first-critical-path (no authoritative empty result).
