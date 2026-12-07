---
vaccine: drone-gate-before-deploy
generation: "202612070033"
dose: every-commit
---
Disease
cosmic's explore-code.yml publishes whatever is on main, on every push and every night, and no Drone View check stands in front of the deploy. ci.sh ran only in the push guard on the build machine. A nightly rebuild, or a push made some other way, went live with no gate at all. Where a gate does exist, a job that runs on `if: always()` can still deploy after the gate failed.

Symptom
In a tree that holds Drone View (tools/explore/theme/pilot.html):
- a workflow has a job that publishes Pages (actions/deploy-pages, upload-pages-artifact or a gh-pages push), but neither that job nor any job it needs, directly or through others, runs tools/explore/theme/ci.sh as a blocking step (no `|| true`, no `continue-on-error: true`);
- a job on that path runs on `always()` without requiring a needed job's success.

Antibody
```js
export default ({ droneView, workflows }) => {
  if (!droneView || !droneView.tree) return { skip: 'no Drone View in this tree' };
  const out = [];
  const parse = text => {
    const lines = text.split('\n'), jobs = {}; let inJobs = false, cur = null;
    for (const l of lines) {
      if (/^jobs:\s*$/.test(l)) { inJobs = true; continue; }
      if (inJobs && /^\S/.test(l)) { inJobs = false; cur = null; }
      if (!inJobs) continue;
      const m = l.match(/^  ([A-Za-z0-9_-]+):\s*$/);
      if (m) { cur = jobs[m[1]] = { name: m[1], text: '', needs: [], cond: '' }; continue; }
      if (cur) cur.text += l + '\n';
    }
    for (const j of Object.values(jobs)) {
      const inl = j.text.match(/^    needs:\s*\[([^\]]*)\]/m) || j.text.match(/^    needs:\s*([A-Za-z0-9_-]+)\s*$/m);
      if (inl) j.needs = inl[1].split(',').map(x => x.trim()).filter(Boolean);
      else { const blk = j.text.match(/^    needs:\s*\n((?:      - .*\n)+)/m); if (blk) j.needs = blk[1].split('\n').map(x => x.replace(/^\s*-\s*/, '').trim()).filter(Boolean); }
      const c = j.text.match(/^    if:\s*(.*(?:\n      .*)*)/m); j.cond = c ? c[1] : '';
    }
    return jobs;
  };
  const DEPLOY = /actions\/deploy-pages@|actions\/upload-pages-artifact@|peaceiris\/actions-gh-pages@|git push[^\n]*gh-pages/;
  const GATE = l => /tools\/explore\/theme\/ci\.sh\b/.test(l) && !/\|\|\s*(true|:|exit 0)/.test(l) && !/^\s*#/.test(l);
  for (const w of workflows || []) {
    const jobs = parse(w.text);
    for (const j of Object.values(jobs)) {
      if (!DEPLOY.test(j.text)) continue;
      const path = [], todo = [j.name], seen = new Set();
      while (todo.length) { const n = todo.shift(); if (seen.has(n) || !jobs[n]) continue; seen.add(n); path.push(jobs[n]); todo.push(...jobs[n].needs); }
      const gates = path.filter(x => x.text.split('\n').some(GATE) && !/continue-on-error:\s*true/.test(x.text));
      if (!gates.length) { out.push(`.github/workflows/${w.file}: job ${j.name} publishes Pages and no job on its path runs tools/explore/theme/ci.sh as a blocking step`); continue; }
      for (const x of path) if (/always\(\)/.test(x.cond) && !/result\s*==\s*'success'|success\(\)/.test(x.cond)) out.push(`.github/workflows/${w.file}: job ${x.name} on the path to ${j.name} runs on always() without requiring success, so it can deploy after the gate failed`);
    }
  }
  return out;
};
```

Dose
Run on every commit, so a workflow change that removes the gate is red before it merges. The check reads workflow text. It cannot know whether ci.sh is green on the commit: the gate job decides that at run time. To prove the gate itself, flip one byte of a module on a scratch branch and require red, as GRIDATLAS-WAY rule 4 says.

Status on 7 December 2026: it runs tonight. It is red on cosmic main d60192d and on train/5-pre: explore-code.yml's deploy needs only build. It turns green when the ci.sh workflow job (L01b, with Z1's workflow commits) and IG5's gate (pkg/IG5-gate) put ci.sh in front of deploy.

Provenance
GRIDATLAS-WAY.md rule 4, from lesson GA-S10 (docs/CI.md and the cartridge proof before publishing). The disease is recorded in STATUS.md, and in L01's ci.sh header (its exit code is the gate). IG6's merge notes record the always() trap ("because build and deploy use always() ... or a red gate would not stop them"). Filed by IG4 on owner addendum 54.
