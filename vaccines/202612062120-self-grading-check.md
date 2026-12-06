---
vaccine: self-grading-check
generation: "202612062120"
dose: every-commit
---
Disease
A check grades itself: its "expected failure, waiting for the package" verdict is taken from the very value it is checking. When the feature it guards disappears, the check reads "expected" instead of "broken", so the gate stays green over a loss.

Symptom
A test helper that takes both a result and an expected-failure flag (for example `chk(name, ok, pkg, built=...)`) is called with a flag that is computed from the result it grades: the same expression (`ok=sat_default, built=sat_default`), an expression sharing a variable with it (`ok=not bad, built=False if bad else True`), or a value the same file grades as a result elsewhere (`built=sat_default` on a second check). A literal (True, False, None) or no flag at all is healthy: the flag then comes from a mark or a register in the tree, not from the observation.

Antibody
```js
export default ({ checkSources }) => {
  const S = Object.entries((checkSources && checkSources.sources) || {});
  if (!S.length) return { skip: checkSources && checkSources.tests ? 'no test helper here takes both a result and an expected-failure flag' : 'no test files here' };
  const RES = /^(ok|passed|pass_|result|actual|observed|outcome|good)$/, EXP = /^(built|expected|expect|xfail|pending|known|waiting|landed)$/;
  const LIT = /^(True|False|None|true|false|null|undefined|-?\d+(\.\d+)?|(['"]).*\3)$/s;
  const WORDS = new Set('and or not in is if else for lambda True False None true false null undefined bool any all len int float str list dict set tuple isinstance round max min sum abs sorted re typeof new this self Math Number String Boolean Array Object JSON'.split(' '));
  const split = s => {   // top-level comma split that respects brackets and string literals
    const out = []; let depth = 0, cur = '', q = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { cur += c; if (c === '\\') { cur += s[++i] || ''; continue; } if (s.startsWith(q, i)) { cur += q.slice(1); i += q.length - 1; q = null; } continue; }
      if (s.startsWith('"""', i) || s.startsWith("'''", i)) { q = s.slice(i, i + 3); cur += q; i += 2; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; cur += c; continue; }
      if ('([{'.includes(c)) depth++;
      if (')]}'.includes(c)) depth--;
      if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  const closeAt = (t, open) => {   // index of the bracket closing t[open], or -1; bounded
    let depth = 0, q = null;
    for (let i = open; i < t.length && i < open + 6000; i++) {
      const c = t[i];
      if (q) { if (c === '\\') { i++; continue; } if (t.startsWith(q, i)) { i += q.length - 1; q = null; } continue; }
      if (t.startsWith('"""', i) || t.startsWith("'''", i)) { q = t.slice(i, i + 3); i += 2; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return i; }
    }
    return -1;
  };
  const names = e => {
    const bare = e.replace(/[rbfuRBFU]{0,2}("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g, ' ');
    const bound = new Set([...bare.matchAll(/\bfor\s*\(?\s*([\w\s,]+?)\s*\)?\s+(?:in|of)\b/g)].flatMap(m => m[1].split(/[\s,]+/)));
    return new Set([...bare.matchAll(/(^|[^.\w])([A-Za-z_]\w*)/g)].map(m => m[2]).filter(n => !WORDS.has(n) && !bound.has(n)));
  };
  const norm = e => e.replace(/\s+/g, '');
  const short = e => { const s = e.replace(/\s+/g, ' '); return s.length > 60 ? s.slice(0, 57) + '...' : s; };
  const out = [];
  for (const [path, text] of S) {
    const tops = [0, ...[...text.matchAll(/\n(?=(?:async\s+)?(?:def|function|class)\s)/g)].map(m => m.index + 1)];
    const scopeOf = i => { let s = 0; for (const t of tops) { if (t > i) break; s = t; } return s; };
    const widen = (e, scope, at) => {   // one step: a plain variable is read as the expression last assigned to it in the same function
      const n = names(e), body = text.slice(scope, at);
      for (const v of [...n]) { const a = [...body.matchAll(new RegExp(`^[ \\t]*${v}\\s*=(?!=)\\s*(.+)$`, 'gm'))].pop(); if (a) for (const w of names(a[1])) n.add(w); }
      return n;
    };
    const helpers = [];
    const DEF = /(?:\bdef\s+(\w+)\s*\(|\bfunction\s+(\w+)\s*\(|\b(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\()/g;
    for (const m of text.matchAll(DEF)) {
      const open = m.index + m[0].length - 1, close = closeAt(text, open);
      if (close < 0) continue;
      const params = split(text.slice(open + 1, close)).map(p => (p.match(/^\**\s*(\w+)/) || [])[1]).filter(Boolean);
      const r = params.findIndex(p => RES.test(p)), x = params.findIndex(p => EXP.test(p));
      if (r >= 0 && x >= 0) helpers.push({ fn: m[1] || m[2] || m[3], r, x, rn: params[r], xn: params[x], at: m.index });
    }
    for (const h of helpers) {
      const calls = [];
      const CALL = new RegExp(`(^|[^\\w.])${h.fn}\\s*\\(`, 'g');
      for (const m of text.matchAll(CALL)) {
        const open = m.index + m[0].length - 1, start = m.index + m[1].length;
        if (/\b(def|function)\s+$/.test(text.slice(Math.max(0, start - 12), start))) continue;   // the definition itself
        const close = closeAt(text, open);
        if (close < 0) continue;
        const args = split(text.slice(open + 1, close)), pos = [], kw = {};
        for (const a of args) { const k = a.match(/^(\w+)\s*=(?!=)\s*([\s\S]*)$/); if (k) kw[k[1]] = k[2].trim(); else if (!/^\*/.test(a)) pos.push(a); }
        const res = kw[h.rn] ?? pos[h.r], exp = kw[h.xn] ?? pos[h.x];
        if (res === undefined) continue;
        calls.push({ res, exp, at: start, scope: scopeOf(start), line: text.slice(0, start).split('\n').length });
      }
      for (const c of calls) {
        if (c.exp === undefined || LIT.test(c.exp.trim())) continue;
        const resNames = widen(c.res, c.scope, c.at);
        const shared = [...widen(c.exp, c.scope, c.at)].filter(n => resNames.has(n));
        const gradedHere = calls.some(o => o.scope === c.scope && norm(o.res) === norm(c.exp));
        if (shared.length || gradedHere)
          out.push(`${path}:${c.line} ${h.fn}() takes its expected-failure flag ${h.xn}=${short(c.exp)} from ${gradedHere && !shared.length ? 'a value this file grades as a result' : `the value it grades (${h.rn}=${short(c.res)})`}; take it from a mark in the tree or a literal`);
      }
    }
  }
  if (!out.length && checkSources.truncated) return { skip: 'test files were left unread (over 512 KB a file or 6 MB in all); the check is incomplete' };
  return out;
};
```

Dose
On every commit that touches a test. Whether a rule is "expected to fail because its package has not landed" is decided by something in the tree (the package's own file, marker or manifest row, read from a register), or written as a literal; never by the observation the rule is checking. A lost feature must read BROKEN, not "waiting". Limits, stated: the antibody follows a value one step (the same expression, a shared variable, or a value graded elsewhere in the same file); a flag computed in a helper from the same observation under another name is not seen. A tree whose test files were too large to read reports a skip, never immune.

Provenance
Cosmic owner-rules test (tools/explore/theme/test_highway_rules.py, pkg/A8 a381bde and train/4-pre 5d8926e), 6 December 2026: chk(name, ok, pkg, built=ok) at H0, H1, H10, H12, H14, H15, H19 and H21, so the satellite default, the compass, offline, the landmarks, guards G9 and G10 and the supersonic leg would each read "expected" if lost; H13's "unknown voltage never drawn as the 33 kV class" was failing and reported as "waiting for WP15" (built=False if bad else True). Found by V4 (/tmp/vk/build/V4/REVIEW.md finding 1, planted fault P6), ruled in neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/orders/RELAY-2042.md section 3, named disease 1 in reports/VACCINES-1000.md. Filed by C1 on the owner's order of 21:11Z ("ask 5x opus agents to assess it and implement it immediately"), order VACCINE-5.
