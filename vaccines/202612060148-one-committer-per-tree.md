---
vaccine: one-committer-per-tree
generation: "202612060148"
dose: every-commit
---
Disease
Two agents push the same repository or folder with different intentions, each believing it is the only committer.

Symptom
Two roster lines in SESSIONS/<session>/ROSTER.md that both claim to be the sole committer of the same scope ("sole cosmic committer", "sole committer to X"), with neither marked as reassigned.

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/ROSTER\.md$/.test(p));
  if (!S.length) return { skip: 'no SESSIONS/<session>/ROSTER.md here' };
  const out = [];
  for (const [p, text] of S) {
    const owner = new Map();
    text.split('\n').forEach((line, i) => {
      const f = line.split('|').map(s => s.trim());
      if (f.length < 4 || !/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/.test(f[0]) || /\breassigned\b/i.test(line)) return;
      const m = f[1].match(/\bsole\s+committer\s+(?:to|for|of)\s+([\w./-]+(?:\s+[\w./-]+)?)/i) || f[1].match(/\bsole\s+([\w./-]+(?:\s+[\w./-]+)?)\s+committer\b/i);
      if (!m) return;
      const key = m[1].toLowerCase();
      const prev = owner.get(key);
      if (prev && prev.name !== f[0]) out.push(`${p}:${i + 1} ${f[0]} and ${prev.name} (line ${prev.line}) both claim to be the sole committer of "${key}"`);
      else owner.set(key, { name: f[0], line: i + 1 });
    });
  }
  return out;
};
```

Dose
On every spawn, that is every commit of a roster line. A handover marks the earlier line as reassigned before the new committer pushes. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V5 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules one-active-scope.
