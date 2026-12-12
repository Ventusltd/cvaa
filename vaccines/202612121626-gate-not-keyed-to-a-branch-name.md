---
vaccine: gate-not-keyed-to-a-branch-name
generation: "202612121626"
dose: every-commit
---
Disease
A browser or proof job is written to run only when a pull request comes from one named branch. It passes once for that branch, and then never runs again: a fix proposed from any other branch, or the next build of the same feature, gets no browser check at all, while the list of green checks still looks complete.

Symptom
A workflow job whose `if:` condition consists only of comparisons of the branch name (`head.ref == '...'`, `startsWith(...head.ref, '...')`, `github.ref == '...'`) joined by `||`, with nothing about the files the pull request changes.

Antibody
```js
export default ({ workflows }) => {
  const W = workflows || [];
  if (!W.length) return { skip: 'no workflows in this tree' };
  const out = [];
  for (const { file, text } of W) {
    const lines = text.split('\n');
    let inJobs = false, job = null;
    lines.forEach((line, i) => {
      if (/^jobs:\s*$/.test(line)) { inJobs = true; return; }
      if (inJobs && /^\S/.test(line)) inJobs = false;
      const j = inJobs && line.match(/^  ([\w-]+):\s*$/);
      if (j) { job = j[1]; return; }
      const c = job && line.match(/^    if:\s*(.+)$/);
      if (!c) return;
      const expr = c[1].replace(/\$\{\{|\}\}/g, '').trim();
      const parts = expr.replace(/^\(|\)$/g, '').split(/\|\|/).map(s => s.trim().replace(/^\(|\)$/g, '').trim());
      const BRANCH = /^(?:github\.event_name\s*==\s*'pull_request'\s*&&\s*)?\(?\s*(?:github\.event\.pull_request\.head\.ref|github\.head_ref|github\.ref)\s*==\s*'[^']+'\s*\)?$|^startsWith\(\s*(?:github\.event\.pull_request\.head\.ref|github\.head_ref|github\.ref)\s*,\s*'[^']+'\s*\)$/;
      if (parts.length && parts.every(s => BRANCH.test(s))) out.push(`.github/workflows/${file}:${i + 1} job ${job} runs only for named branches (${parts.length}); key it to the files the pull request changes, or to the generation it adds, so every proposal gets the check`);
    });
  }
  return out;
};
```

Dose
On every commit of a workflow. A check that matters runs for every pull request that changes what it checks. Existing branch-keyed jobs may be recorded as a ratchet in cvaa.json, which can only fall.

Provenance
CC-001 / Course of Time, 12 December 2026. G08 (checkpoints NOTES-G08.md section C): PR 199 (26ebdf46) adds job cc001-walking-segment-browser to .github/workflows/pr-file-size-guard.yml that runs only for engineering/cc001-rn16-current-origin or engineering/cc001-walking-segment-snap and only the 202612121038 proof; the local fix branch engineering/cc001-cot-walking would get no browser run. The same file on main carries many jobs keyed the same way. Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
