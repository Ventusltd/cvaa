---
vaccine: wrapper-exits-with-test-status
generation: "202612062140"
dose: every-commit
---
Disease
A shell script runs a test and then ends on a command that succeeds whatever the test did: an echo, a printf, `exit 0`, a log line. Or it pipes the test into tee, grep or tail, so the line's status is the last command's. The script exits 0 on a red run, and whoever reads its exit code reports the run as clean.

Symptom
A report or a note that says a run was clean, "exit 0", while the log's own summary line says "1 failed". In the repository: a .sh or .bash file with a test command (pytest, playwright test, node --test, npm test, a brun or gate wrapper) after which nothing exits with the test's status, or a test piped into another command with neither `set -o pipefail` nor PIPESTATUS.

Antibody
```js
export default ({ tests }) => {
  const S = Object.entries((tests && tests.shells) || {});
  // A test in command position: at the start, after ; & | ( $( then do else, or after nice, timeout, env, exec, time
  // and variable assignments. A wrapper's name passed as an argument (a usage string, a function call) is not a run.
  const TEST = /(?:^|[;&|(]|\$\(|\b(?:then|do|else|exec|time|env|nice(?:\s+-n\s*-?\d+)?|timeout\s+\S+)\s)\s*(?:[A-Za-z_]\w*=\S*\s+)*(?:(?:\S+\s+-m\s+)?pytest|(?:npx\s+)?playwright\s+test|node\s+--test|npm\s+(?:run\s+)?test|[\w./$"-]*(?:brun|gate)[\w-]*\.sh)\b/;
  const SAYS = /^\s*(echo|printf|log|say|step|:)\b/;
  const out = []; let seen = 0;
  for (const [p, text] of S) {
    const code = text.split('\n').map(l => (/^\s*#/.test(l) ? '' : l.replace(/\s+#[^'"]*$/, '').replace(/\$\{[^}]*\}/g, '$v')));
    const runs = code.map((l, i) => (TEST.test(l) && !SAYS.test(l) && !/^\s*\w+\s*\(\)\s*\{?\s*$/.test(l) ? i : -1)).filter(i => i >= 0);
    if (!runs.length) continue;
    seen++;
    const pipefail = /set\s+-[a-z]*o\s+pipefail|set\s+-o\s+pipefail|PIPESTATUS/.test(text);
    const errexit = code.some(l => /^\s*set\s+(-[a-z]*e[a-z]*\b|-o\s+errexit)/.test(l));
    for (const i of runs) {
      const after = code[i].slice(code[i].search(TEST));
      if (!pipefail && /[^|]\|\s*[A-Za-z]/.test(after)) out.push(`${p}:${i + 1} pipes a test into another command, so the line's status is that command's, not the test's: add set -o pipefail or read PIPESTATUS`);
    }
    const lastRun = runs[runs.length - 1];
    let last = code.length - 1; while (last >= 0 && !code[last].trim()) last--;
    const tail = code.slice(lastRun + 1);
    const keeps = lastRun === last
      || /^\s*exec\s/.test(code[lastRun])
      || /\|\|\s*(exit|return)\b/.test(code[lastRun])
      || tail.some(l => /\bexit\s+("?\$|[1-9])|\|\|\s*exit\b|\breturn\s+("?\$|[1-9])/.test(l))
      || (errexit && !/\|\|/.test(code[lastRun]))
      || /^\s*(\[\[?|test\s)/.test(code[last]);
    if (!keeps) out.push(`${p}:${lastRun + 1} runs a test, but the script ends at line ${last + 1} with "${code[last].trim().slice(0, 60)}" and nothing after the test exits with its status, so a red run exits 0: end with rc=$?; ...; exit $rc, and report the log's summary line, never the exit code`);
  }
  if (!out.length && tests.truncated) return { skip: 'the bounded read of shell scripts was cut short; not called immune on a partial read' };
  if (!seen) return { skip: 'no shell script here runs a test' };
  return out;
};
```

Dose
On every commit of a shell script. A wrapper ends with the test's own exit code (`rc=$?; ...; exit $rc`, or `exit $((a|b))` for several), or makes the test its last command, or runs under `set -e` without swallowing the status. A test piped into tee or grep needs `set -o pipefail` or PIPESTATUS. Reports quote the log's summary line ("11 passed, 1 failed"), never "exit 0": that half is a rule for people and reviewers, because report prose is too varied for a check without false alarms (measured: 18 of 749 Markdown files in the link repository say "exit 0" near a run, most of them honest). A folder that is not a repository can be checked too: `node inoculate.mjs <folder>`.

Provenance
Owner addendum 33 (neural-link-between-agents@6bf1b44, 6 December 2026 21:13Z): "write a 1000 words how it can be more efficient using a cvaa vaccine process ... and implement it immediately"; SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/reports/VACCINES-1000.md disease 2, orders/VACCINE-5.md lane C2. The rule it encodes: neural-link-between-agents@db09410 ops/RULES.md (20:21Z, N2's correction): "a script whose last command is an echo exits 0 on a red run ... report the summary line of the log, never exit 0". Seen again the same day in lane scripts on the shared build machine (session-local, under /tmp/vk/build, not in any repository): a reduced train gate wrapper ending in `echo "part1=$rc1 part2=$rc2" > RESULT`, a suite-timing loop ending in `echo DONE`, and an A/B script that piped pytest into grep and ended with `exit 0`; all three fire on this antibody, while the cosmic pilot gate (tools/explore/live/pilot_gate.sh, ends with an echo after an `exit 1` on red) and the slot's own wrappers (exit "$rc") stay silent. Filed by C2, a VACCINE-5 lane.
