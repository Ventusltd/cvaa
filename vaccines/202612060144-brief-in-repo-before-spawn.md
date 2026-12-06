---
vaccine: brief-in-repo-before-spawn
generation: "202612060144"
dose: every-commit
---
Disease
An agent starts from a brief that lives only in /tmp. When the session ends the brief vanishes, and a successor sees a name and a role but not the mandate it was given.

Symptom
A line in SESSIONS/<session>/ROSTER.md (`CODENAME | role | owns | time`) whose every path is under /tmp/, so nothing it owns or was briefed by can be opened from the repository. Successors re-derive the brief from chat, or not at all.

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/ROSTER\.md$/.test(p));
  if (!S.length) return { skip: 'no SESSIONS/<session>/ROSTER.md here' };
  const out = [];
  for (const [p, text] of S) text.split('\n').forEach((line, i) => {
    const f = line.split('|').map(s => s.trim());
    if (f.length < 4 || !/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/.test(f[0])) return;
    const paths = f.slice(1, -1).join(' ').match(/(?:^|[\s,;(])(\/tmp\/[^\s,;)]*|[\w.-]+\/[^\s,;)]*)/g) || [];
    const clean = paths.map(s => s.replace(/^[\s,;(]+/, ''));
    if (clean.length && clean.every(s => s.startsWith('/tmp/'))) out.push(`${p}:${i + 1} ${f[0]} names only /tmp paths; commit its brief to a repo and name that path before the agent starts`);
  });
  return out;
};
```

Dose
On every commit of a roster line. The brief is committed first and named in the line; a /tmp working folder may sit beside it, never instead of it. The check reads the roster only: whether the named repo path existed before the registration time is for the reviewer to confirm from git history. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V1 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules memory-store-complete (a store with holes still answers) and context-diet (a brief names files, it does not inline them).
