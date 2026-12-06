---
vaccine: grid-first-for-agents
generation: "202612060151"
dose: every-commit
---
Disease
Critical-path work waits on optional enrichment: a feature agent ships a new module while a correctness finding (a wrong radius, unknown shown as zero) stays open.

Symptom
A plan or queue in SESSIONS/<session>/ (PLAN, NEXT-SCOPE, PRIORITY-QUEUE) that names a correctness finding but records no order that puts its fix before new modules.

Antibody
```js
export default ({ sessions }) => {
  const S = Object.entries((sessions && sessions.sources) || {}).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/[^/]*(PLAN|NEXT-SCOPE|PRIORITY-QUEUE)[^/]*\.md$/.test(p));
  if (!S.length) return { skip: 'no plan, next-scope or priority-queue file in SESSIONS/<session>/ here' };
  const out = [];
  for (const [p, text] of S) {
    if (!/\bcorrectness\b|\bradius\b|unknown,? never zero|unknown vs\.? zero/i.test(text)) continue;
    if (!/\bfix(?:es|ed)?\b[^.\n]{0,80}\b(before|first|ahead of)\b|\bcorrectness first\b|\bbefore new modules\b/i.test(text)) out.push(`${p} names a correctness finding but records no order that fixes it before new modules ship`);
  }
  return out;
};
```

Dose
On every commit of a plan. The plan says in words that correctness fixes land first; the check reads that the order is recorded, not that it was followed. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V8 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules grid-first-critical-path (draw essential geometry first, enrich asynchronously; never invent results).
