---
vaccine: browser-suite-only-through-queue
generation: "202612062141"
dose: every-commit
---
Disease
On a machine where browsers may start only through one queue, a written test command starts one outside it. The usual costume is a filter: `pytest -k "not browser"` or `-m` meant to pick the quick checks, which does not keep out a test that takes a browser fixture, so Chromium starts beside a gate run on two cores and turns somebody else's run red.

Symptom
A gate failure that will not reproduce alone; a browser process seen when the queue starts a run. In the repository, where cvaa.json names the queue wrapper (`"browser_queue": ["brun.sh"]`): a line in a script, a runbook or a brief that runs pytest on a suite which starts a browser (it imports Playwright, or a test takes a browser fixture such as page), or runs pytest with -k or -m and no file, or on a folder that holds such a suite, without the queue wrapper on the same line.

Antibody
```js
export default ({ tests, config }) => {
  const queue = Array.isArray(config && config.browser_queue) ? config.browser_queue.filter(q => typeof q === 'string' && q) : [];
  if (!queue.length) return { skip: 'no browser queue declared here (cvaa.json "browser_queue" names the wrapper every browser run must go through)' };
  if (!tests) return { skip: 'no test context' };
  const py = Object.entries(tests.python || {});
  const fixtures = new Set(['page', 'browser', 'context', 'browser_context', 'browser_type']);
  for (const [p, t] of py) if (/(^|\/)conftest\.py$/.test(p) && /playwright/i.test(t))
    for (const m of t.matchAll(/@pytest\.fixture[^\n]*\n(?:\s*@[^\n]*\n)*\s*def\s+(\w+)/g)) fixtures.add(m[1]);
  const base = p => p.split('/').pop();
  const suites = new Set();
  for (const [p, t] of py) {
    if (!/(^|\/)(test_[^/]*|[^/]*_test)\.py$/.test(p)) continue;
    const uses = /^\s*(from|import)\s+playwright\b/m.test(t)
      || [...t.matchAll(/def\s+test_\w*\s*\(([^)]*)\)/g)].some(m => m[1].split(',').some(a => fixtures.has(a.trim().split(/[\s:=]/)[0])));
    if (uses) suites.add(p);
  }
  const extra = (Array.isArray(config.browser_suites) ? config.browser_suites : []).filter(s => typeof s === 'string').map(s => new RegExp(s));
  if (!suites.size && !extra.length) return { skip: 'no test suite here starts a browser; nothing to protect' };
  const names = new Set([...suites].map(base));
  const dirs = new Set(); for (const s of suites) { const parts = s.split('/'); for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join('/')); }
  const isSuite = a => { const f = a.replace(/::.*$/, '').replace(/["']/g, ''); return suites.has(f) || names.has(base(f)) || extra.some(r => r.test(f)); };
  const shells = (tests.shells) || {};
  const queued = new Set();
  for (const { text } of tests.lines || []) if (queue.some(q => text.includes(q))) for (const m of text.matchAll(/[\w.-]+\.(sh|bash)\b/g)) queued.add(m[0]);
  for (const [p, t] of Object.entries(shells)) {
    if (queue.some(q => t.includes(q)) && /\bflock\b/.test(t)) queued.add(base(p));
    if (/playwright/.test(t) && /ImportError/.test(t)) queued.add(base(p));
  }
  const out = [];
  for (const { path, line, text } of tests.lines || []) {
    if (queue.some(q => text.includes(q)) || queued.has(base(path)) || queue.some(q => base(path) === base(q))) continue;
    // In prose (Markdown, text) only a command counts: a backtick span, or a line that starts as a command.
    const quoted = text.split('`').filter((_, i) => i % 2);
    const startsAsCommand = /^\s*(\$\s+)?([A-Z_][A-Z0-9_]*=\S*\s+)*(cd\s|nice\s|timeout\s|env\s|python3?\s+-m\s+pytest|pytest\s)/.test(text);
    const segs = /\.(md|txt)$/.test(path) ? [...quoted, ...(startsAsCommand ? [text] : [])] : [text];
    for (const seg of segs) {
      const m = seg.match(/(?:^|[\s;&(|])(?:[A-Z_][A-Z0-9_]*=\S*\s+)*(?:python3?\s+-m\s+)?pytest\s+(.*)$/);
      if (!m) continue;
      const args = m[1].split(/\s+/).filter(Boolean);
      const named = args.filter(a => /\.py(::\S*)?["']?$/.test(a));
      const filter = args.some(a => /^-[km](\S|$)/.test(a));
      const hit = named.filter(isSuite);
      if (hit.length) out.push(`${path}:${line} runs ${base(hit[0].replace(/::.*$/, ''))}, which starts a browser, outside ${queue[0]}${filter ? '; a -k or -m filter does not keep out a test that takes a browser fixture' : ''}`);
      else if (!named.length && filter) out.push(`${path}:${line} runs pytest with a -k or -m filter and names no file, outside ${queue[0]}: a filter does not keep out a test that takes a browser fixture; name the files, or go through the queue`);
      else if (!named.length && args.some(a => dirs.has(a.replace(/["']/g, '').replace(/\/$/, '')))) out.push(`${path}:${line} runs pytest on a folder that holds browser suites, outside ${queue[0]}`);
      break;
    }
  }
  if (!out.length && tests.truncated) return { skip: 'the bounded read of test commands and suites was cut short; not called immune on a partial read' };
  return out;
};
```

Dose
On every commit of a script, a runbook or a brief, in a repository that declares its queue in cvaa.json (`"browser_queue": ["brun.sh", "gate.sh"]`; optional `"browser_suites"`, regular expressions for suites that live in another repository). Without that declaration the antibody reports a skip, never immune: on a CI runner a browser suite outside any queue is normal. Declare it where commands are instructions (scripts, runbooks, briefs). A link repository also keeps records that quote past commands, and those fire too (measured on the VACCINE-5 swarm folder with a loose suite list: 21 lines, nearly all records), so there give an exact browser_suites list and expect to read each finding. A browser run goes through the queue, one file named at a time; outside it, run only files that need no browser, named one by one. This guards commands that are written down. A command typed into a shell leaves nothing in a repository, which is how the incidents below happened; the check that sees those is at run time, in the test folder itself: a conftest.py that refuses to start a browser unless the process holds the queue's lock (A3's hunk on the build machine, /tmp/vk/build/A3/HUNKS/conftest.py.diff, session-local, for the cosmic push holder to land).

Provenance
Owner addendum 33 (neural-link-between-agents@6bf1b44, 6 December 2026 21:13Z), SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/reports/VACCINES-1000.md disease 3, orders/VACCINE-5.md lane C2. Incidents, same session: orders/RELAY-1830.md (N1 ran test_pilot_keymap.py with a -k filter meant for its no-browser checks; seven tests took the page fixture and started Chromium outside brun.sh for about 16 seconds while a gate run of test_pilot_tiles.py went red), reports/N3.md (a -k filter ran Chromium outside the slot for 3 s at 18:53Z), reports/WP28.md line 9 (test_pilot_keymap.py with -k), reports/WP13.md line 41 (two test files outside brun). The rule: ops/RULES.md ("a -k filter does not keep out a test that uses a browser fixture (RELAY-1830)"). Seen in a written script the same day: an A/B script on the build machine (session-local) that ran test_pilot_browser.py with plain pytest; it fires on this antibody. Filed by C2, a VACCINE-5 lane.
