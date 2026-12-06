---
vaccine: live-means-read-back
generation: "202612060152"
dose: every-deploy
---
Disease
"Live" or "fixed" is claimed from a commit or a green run, not from reading the deployed page back. A green run can publish older bytes, or none.

Symptom
A line in SESSIONS/<session>/CONTINUITY.md, DECISIONS.md or PRIORITY-QUEUE.md that says live, deployed or fixed beside a commit, without a run id and a `?v=<sha>` read-back URL (or the word UNVERIFIED).

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/(CONTINUITY|DECISIONS|PRIORITY-QUEUE)\.md$/.test(p));
  if (!S.length) return { skip: 'no SESSIONS/<session>/CONTINUITY.md, DECISIONS.md or PRIORITY-QUEUE.md here' };
  const out = [];
  for (const [p, text] of S) text.split('\n').forEach((line, i) => {
    if (!/\b(live|deployed|fixed)\b/i.test(line) || !/\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/.test(line)) return;
    if (/UNVERIFIED/.test(line)) return;
    const run = /\brun\s+\d{8,}\b|actions\/runs\/\d+/.test(line), readBack = /\?v=[0-9a-f]{7,40}\b/.test(line);
    if (!run || !readBack) out.push(`${p}:${i + 1} claims live/deployed/fixed without ${run ? '' : 'a run id'}${!run && !readBack ? ' and ' : ''}${readBack ? '' : 'a ?v=<sha> read-back URL'}`);
  });
  return out;
};
```

Dose
On every deploy. A live claim carries the run id, the URL with ?v=<sha> and the identity observed on the page; anything less is written UNVERIFIED. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V9 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules observed-before-asserted.
