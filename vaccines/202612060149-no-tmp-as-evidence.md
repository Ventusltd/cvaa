---
vaccine: no-tmp-as-evidence
generation: "202612060149"
dose: every-commit
---
Disease
A durable record cites a /tmp path as its evidence. The path is gone when the session ends, so the record asserts something nobody can check.

Symptom
A line in a committed SESSIONS/<session>/CONTINUITY.md or DECISIONS.md that names a /tmp/ path with no repo@commit, sha256 or "session-local" label beside it.

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/(CONTINUITY|DECISIONS)\.md$/.test(p));
  if (!S.length) return { skip: 'no SESSIONS/<session>/CONTINUITY.md or DECISIONS.md here' };
  const out = [];
  for (const [p, text] of S) text.split('\n').forEach((line, i) => {
    if (!/(^|[\s`(])\/tmp\//.test(line)) return;
    if (/[\w.-]+@[0-9a-f]{7,40}\b|\b[0-9a-f]{64}\b|session-local/i.test(line)) return;
    out.push(`${p}:${i + 1} cites a /tmp path without a repo@commit, a sha256 or a session-local label`);
  });
  return out;
};
```

Dose
On every commit to a SESSIONS folder. Carry the file into the repository and cite it there, give its sha256, or say plainly that it is session-local. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V6 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules kuiper-belt-record-paths-not-prose (literal, checkable references) and derived-state-not-authored.
