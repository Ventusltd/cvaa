---
vaccine: working-tree-is-not-memory
generation: "202612060150"
dose: every-commit
---
Disease
A session ends with unpushed and untracked work in project clones. The working tree was the only copy, and nobody listed it.

Symptom
SESSIONS/<session>/CONTINUITY.md with no `git status --short` listing. On 5 December 2026 about 19 changed files from 5 agents sat unpushed in one clone, some untracked.

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/CONTINUITY\.md$/.test(p));
  if (!S.length) return { skip: 'no SESSIONS/<session>/CONTINUITY.md here' };
  return S.filter(([, text]) => !/git status --short/.test(text)).map(([p]) => `${p} carries no git status --short listing of the project clones; list each clone's working tree, or say it is clean`);
};
```

Dose
On every hand-back. The integrator puts `git status --short` for each clone in its outbox message, and the continuity record carries that list (or the word clean per clone). Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V7 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules memory-store-complete and rollback-exists.
