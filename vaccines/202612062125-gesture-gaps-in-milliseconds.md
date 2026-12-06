---
vaccine: gesture-gaps-in-milliseconds
generation: "202612062125"
dose: every-commit
---
Disease
A gesture or its test counts frames where it means time. A double tap scripted as "tap, wait five frames, tap" is 120 ms apart at 60 frames a second and 474 ms apart at 15, outside a 450 ms window, so the same script passes on a fast machine and fails on a loaded one, while the real finger on a phone passes either way. A gesture window declared in frames has the same fault in the product: it changes with the frame rate.

Symptom
In a test-named file, two input events (tap, click, press, pointerdown or pointerup, touchstart or touchend, mouse down or up) with a frame-count wait between them (`frames(5)`, `_frames(pg, 4)`, `wait_frames(3)`), on one line or on the lines either side. In source code, a tap, press, hold, swipe or gesture window declared as a number of frames (`DOUBLE_TAP_FRAMES = 8`, `holdFrames: 20`). On 6 December 2026 the first browser run of the cosmic map hand (A4) failed its double tap for exactly this reason, at 15 frames a second.

Antibody
```js
export default ({ timing, loops }) => {
  const tests = Object.entries((timing && timing.tests) || {});
  const code = Object.entries((loops && loops.sources) || {}).filter(([p]) => /\.(m?js|cjs|ts|py)$/.test(p) && !(timing && timing.tests && p in timing.tests));
  if (!tests.length && !code.length) return { skip: 'no test-named files and no source files in the snapshot' };
  const INPUT = /\b(?:tap|double_?tap|dbl_?tap|press|click|touch(?:start|end)?|pointer(?:down|up)|mouse\.(?:down|up)|touchscreen\.tap)\b\s*\(|['"](?:pointer(?:down|up)|touch(?:start|end)|mouse(?:down|up))['"]/i;
  const FRAMES = /\b(?:_?frames|wait_?frames|next_?frames|skip_?frames|raf_?n|ticks)\s*\(\s*(?:\w+\s*,\s*)?\d+\s*\)/i;
  const WINDOW = /\b(?:double_?tap|dbl_?tap|tap|press|long_?press|hold|click|swipe|fling|gesture|touch|pinch)\w*?_?frames?\b\s*[=:]\s*\d/i;
  const out = [];
  for (const [p, text] of tests) {
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      if (/frame-count:/.test(line)) return;
      const m = line.match(FRAMES); if (!m) return;
      const before = line.slice(0, m.index), after = line.slice(m.index + m[0].length);
      const prev = before.trim() ? before : (lines[i - 1] || ''), next = after.trim() ? after : (lines[i + 1] || '');
      if (INPUT.test(prev) && INPUT.test(next)) out.push(`${p}:${i + 1} the gap between two input events is counted in frames (${m[0].trim()}); state it in milliseconds, or mark the line "frame-count: <reason>"`);
    });
  }
  for (const [p, text] of code) text.split('\n').forEach((line, i) => {
    if (!/frame-count:/.test(line) && WINDOW.test(line)) out.push(`${p}:${i + 1} a gesture window is declared in frames; declare it in milliseconds, or mark the line "frame-count: <reason>"`);
  });
  return out;
};
```

Dose
Every commit. Gesture and timing code states its windows in milliseconds and reads a clock; a test that makes a timed gesture spaces its events by a clock (`setTimeout`, `performance.now()`), not by frames drawn. The antibody sees the frame-counted gap and the frame-counted window; it cannot see whether a gesture's no-browser test also runs at slow and uneven frame rates (15 frames a second, and frames of 16 to 120 ms mixed), which the same rule asks for and a reviewer checks. Waiting a few frames for a picture to be drawn is not this disease and is not flagged; a frame count that is truly the thing under test is marked on its line with `frame-count: <reason>`. Source files are read from the repository-wide budget, so in a very large repository some may go unread; test files have their own read.

Provenance
Disease 5 of reports/VACCINES-1000.md in neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206 (6 December 2026), from orders/RELAY-2040.md section 5: A4's scripted double tap in cosmic tools/explore/theme/test_pilot_maphand.py (first version, lines 148 and 151: `tap(...); frames(5); tap(...)`) came out 474 ms apart at 15 frames a second, over the 450 ms window, and failed while real touch passed; A4 fixed it in cosmic commit 2742228. Filed under the owner's order of 21:11Z (orders/VACCINE-5.md) by lane C3. The antibody finds those two lines in that first version and nothing in the current cosmic trees (L01 at 76b5ce5, A4 at 29b8985, A1's train 4 candidate at 6857e8e), whose product code already states its windows in milliseconds (pilot-maphand.js TAP2_MS = 450; pilot-goto.js 450 ms).
