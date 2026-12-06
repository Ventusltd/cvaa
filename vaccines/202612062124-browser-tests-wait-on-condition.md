---
vaccine: browser-tests-wait-on-condition
generation: "202612062124"
dose: every-commit
---
Disease
A browser test waits a fixed time for the page to settle (wait_for_timeout, waitForTimeout, time.sleep, a promise around setTimeout) instead of waiting on the condition it needs. On a busy machine the page is not ready when the time is up, the test fails, and the run is spent; on a quiet machine the time is wasted. Such a suite cannot share the machine, so it also keeps the swarm to one browser lane.

Symptom
A line in a test-named file (test_*.py, test_*.mjs, *.spec.js, *.test.ts, conftest.py and the like) that drives a browser (Playwright or Puppeteer markers in the file) and calls a fixed sleep. On 6 December 2026 the cosmic Drone View suites held 472 such sleeps in 43 files on the train 4 candidate; A3 classed 23 of the 35 files that start a browser as leaning on short fixed sleeps, and a second browser lane was refused for that reason alone.

Antibody
```js
export default ({ timing }) => {
  const tests = Object.entries((timing && timing.tests) || {});
  if (!tests.length) return { skip: 'no test-named files in the snapshot' };
  const BROWSER = /\.launch\(|\b(?:sync|async)_playwright\b|@playwright\/test|\bpuppeteer\b|\bwait_for_(?:timeout|selector|function)\(|\bwaitFor(?:Timeout|Selector|Function)\(|\bnew_page\(|\bnewPage\(/;
  const SLEEP = [/\bwait_for_timeout\s*\(/g, /\bwaitForTimeout\s*\(/g, /\btime\.sleep\s*\(/g, /\basyncio\.sleep\s*\(/g, /Promise\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*setTimeout\(\s*\1\s*,/g];
  const out = [];
  for (const [p, text] of tests) {
    if (!BROWSER.test(text)) continue;
    text.split('\n').forEach((line, i) => {
      if (/fixed-wait:/.test(line)) return;
      let n = 0; for (const re of SLEEP) n += (line.match(re) || []).length;
      for (let k = 1; k <= n; k++) out.push(`${p}:${i + 1} browser test waits a fixed time${n > 1 ? ` (sleep ${k} of ${n} on this line)` : ''}; wait on a condition, or mark the line "fixed-wait: <reason>"`);
    });
  }
  if (timing.truncated || timing.oversize) out.push(`test files not all read (${timing.seen} seen, ${timing.oversize} over 192 KB, truncated: ${timing.truncated}); a partial read is not immunity`);
  return out;
};
```

Dose
Every commit. One finding per fixed sleep, so a repository that already has them subscribes with a baseline in its cvaa.json (`{"vaccine": "browser-tests-wait-on-condition", "max": <count>, "expires": "<date>"}`): a new sleep raises the count past the baseline and fails, and each sleep replaced by a condition wait lets the baseline fall. A fixed wait that is the point of the test (proving that nothing moves for a second, say) stays, marked on its line with `fixed-wait: <reason>`. Tight timeouts on condition waits are not this disease and are not counted. Repositories with no test-named files report a skip, never immune.

Provenance
Disease 4 of reports/VACCINES-1000.md in neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206 (6 December 2026), from A3's classification of the browser suites (reports/A3.md, reports/A3-work/suite-classes.tsv) and the coordinator's ruling in orders/RELAY-2032.md section 3: "wait on a condition, not on a fixed sleep". Filed under the owner's order of 21:11Z ("ask 5x opus agents to assess it and implement it immediately", orders/VACCINE-5.md) by lane C3. Counted with this antibody on cosmic worktrees the same evening: 354 sleeps in 36 files (L01 at 76b5ce5), 472 in 43 files (A1's train 4 candidate at 6857e8e).
