---
vaccine: drone-no-test-weakened
generation: "202612070034"
dose: every-commit
---
Disease
A test that fails is made to pass by expecting less: a limit is raised, a check is skipped or marked as an expected failure, assertions are deleted, or a ci.sh baseline count is raised so more reds are "expected". The product gets worse and CI stays green. The owner's order of 6-7 December 2026 is plain: "Change no tests to expect worse behaviour."

Symptom
In the last 150 commits that touched a test file under tools/explore/ (test_*.py, test_*.mjs, test_*.js):
- an added line in an existing test skips it or marks it as an expected failure (pytest.mark.skip/xfail, pytest.skip(, pytest.xfail(, .skip(). Two kinds of skip are not counted: one that guards for a missing tool or an opt-in measurement ("node not installed", "clone not present", "set X=1 to measure"), and any skip in a file the commit only adds to (a new test cannot be weakened);
- an assertion's number moves the loose way, with the rest of the line unchanged: a `<` or `<=` bound raised, a `>` or `>=` bound lowered;
- one commit removes at least five more assertion lines from a file than it adds.

Also: a ratchet file of ci.sh (tools/explore/theme/ci_cvaa_baseline.tsv, ci_baseline.txt) raises a count, or gains known-red lines, between two of its versions.

A commit whose subject names the owner's ruling ("owner addendum <n>") is excused. That is the only excuse.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.tree) return { skip: 'no Drone View in this tree' };
  if (!D.gitAvailable) return { skip: 'no git history here; a weakened test can only be seen as a change' };
  const out = [], RULING = /\bowner(?:'s)? addendum \d+/i;
  const SKIP = /@pytest\.mark\.(?:skip|xfail)\b|\bpytest\.(?:skip|xfail)\s*\(|\b(?:it|test|describe)\.skip\s*\(/;
  // a skip that guards for a missing tool or an opt-in measurement is not a weaker expectation
  const ENV = /not installed|not present|not available|not on this machine|not at\b|not in the local|clone|set [A-Z][A-Z0-9_]+=|\bno (?:node|browser|playwright|network)\b|requires? (?:node|a browser|playwright)/i;
  const ASSERT = /^\s*assert\b|\bself\.assert\w+\s*\(|\bassert\.\w+\s*\(|\bexpect\s*\(|\bok\s*\(/;
  const NUM = /-?\d+(?:[_,]\d{3})*(?:\.\d+)?/g;
  const num = s => Number(String(s).replace(/[_,]/g, ''));
  const loosened = (a, b) => {
    if (!ASSERT.test(a) || !ASSERT.test(b)) return null;
    const na = a.match(NUM) || [], nb = b.match(NUM) || [];
    if (na.length !== nb.length || a.replace(NUM, '#') !== b.replace(NUM, '#')) return null;
    for (let i = 0; i < na.length; i++) {
      if (num(na[i]) === num(nb[i])) continue;
      let pos = -1, k = -1; const re = new RegExp(NUM.source, 'g'); let m;
      while ((m = re.exec(b))) { k++; if (k === i) { pos = m.index; break; } }
      const before = b.slice(0, pos), after = b.slice(pos);
      const opB = (before.match(/(<=|>=|<|>)\s*$/) || [])[1] || (/(?:LessEqual|LessThan|AtMost)\b/.test(before) ? '<' : /(?:GreaterEqual|GreaterThan|AtLeast)\b/.test(before) ? '>' : '');
      const opA = (after.match(/^[\d_.,]+\s*(<=|>=|<|>)/) || [])[1];
      const up = num(nb[i]) > num(na[i]);
      if (opB === '<' || opB === '<=') return up ? `${na[i]} -> ${nb[i]} (upper bound raised)` : null;
      if (opB === '>' || opB === '>=') return !up ? `${na[i]} -> ${nb[i]} (lower bound lowered)` : null;
      if (opA === '<' || opA === '<=') return !up ? `${na[i]} -> ${nb[i]} (lower bound lowered)` : null;
      if (opA === '>' || opA === '>=') return up ? `${na[i]} -> ${nb[i]} (upper bound raised)` : null;
      return null;
    }
    return null;
  };
  for (const c of D.testCommits || []) {
    if (RULING.test(c.subject)) continue;
    const id = c.sha.slice(0, 7);
    for (const f of c.files) {
      const removedSet = new Set(f.removed.map(x => x.trim()));
      const fresh = !f.removed.length;   // a test file (or block) that only adds lines is new, and a new test cannot be weakened
      if (!fresh) for (const a of f.added) if (SKIP.test(a) && !ENV.test(a) && !removedSet.has(a.trim())) { out.push(`${id} ${f.path}: adds a skip or expected failure: ${a.trim().slice(0, 120)}`); break; }
      for (const r of f.removed) for (const a of f.added) { const why = loosened(r, a); if (why) { out.push(`${id} ${f.path}: an assertion expects less: ${why}: ${a.trim().slice(0, 100)}`); break; } }
      const lost = f.removed.filter(x => ASSERT.test(x)).length - f.added.filter(x => ASSERT.test(x)).length;
      if (lost >= 5) out.push(`${id} ${f.path}: removes ${lost} more assertion lines than it adds`);
    }
  }
  for (const r of D.ratchets || []) for (let i = 1; i < r.versions.length; i++) {
    const a = r.versions[i - 1], b = r.versions[i];
    if (RULING.test(b.subject)) continue;
    if (b.tsv) { for (const [k, n] of Object.entries(b.counts)) if (k in a.counts && n > a.counts[k]) out.push(`${b.sha.slice(0, 7)} ${r.path}: ${k} raised from ${a.counts[k]} to ${n}; a ratchet only falls`); }
    else if (b.lines > a.lines) out.push(`${b.sha.slice(0, 7)} ${r.path}: known reds grew from ${a.lines} to ${b.lines} lines; a ratchet only falls`);
  }
  return out;
};
```

Dose
Run on every commit, against history: a weakened test only shows as a change. Its findings are locations for a person to read. A raised bound can be right, for example when a measured budget really moved. Write the owner's ruling into the commit subject, or put the bound back. The window is the last 150 commits that touched a test file, so an old finding leaves on its own; ci.sh's baseline holds the count measured when the pin moved, and only a new one turns the run red.

Status on 7 December 2026: it runs tonight on any cosmic tree with history.

Provenance
GRIDATLAS-WAY.md rule 4 ("no expectation is loosened to make it pass") and GRIDATLAS-SCHOOL step 3 ("Change no tests to expect worse behaviour"). Precedents: the first-load limit raised to 1,250,000 bytes in train 4b, which was named as owner addendum 37 and so is excused here; ci_cvaa_baseline.tsv's own rule "a count may only fall". Filed by IG4 on owner addendum 54.
