---
vaccine: nearest-tap-wins-across-layers
generation: "202612062132"
dose: every-commit
---
Disease
A tap is given to the first layer, in drawing order, whose pick answers, so a layer drawn above another can take a tap meant for a mark under the finger as long as its own reach is wide enough. In Drone View the landmarks layer (order 95) took any tap within max(22, r + 8) px of a diamond and sat above the whole-network substations (order 29): a tap on City Road Substation at the whole country opened a solar farm 26.8 km away.

Symptom
A loop over layers that calls `<layer>.pick(...)` and returns (or breaks) on the first answer, with no distance compared across layers. Example: cosmic tools/explore/theme/pilot.js tapAt, `for (var i = layers.length - 1; i >= 0; i--) { ... r = l.pick(sx, sy, view); ... if (r) { showCard(...); return; } }`.

Antibody
```js
export default ({ taps }) => {
  const S = Object.entries((taps && taps.sources) || {});
  const out = []; let loops = 0;
  const close = (t, open, limit) => { let d = 0; for (let i = open; i < Math.min(t.length, open + limit); i++) { if (t[i] === '{') d++; else if (t[i] === '}' && --d === 0) return i; } return -1; };
  for (const [p, t] of S) {
    if (/(^|\/)SESSIONS\//.test(p)) continue;
    const call = /([A-Za-z_$][\w$]*(?:\[[^\]\n]{1,40}\])?)\.pick\s*\(/g; let m;
    while ((m = call.exec(t))) {
      if (/^(_|R|lodash|ramda)$/.test(m[1])) continue;
      const from = Math.max(0, m.index - 6000), head = /\b(for|while)\s*\(/g, win = t.slice(from, m.index); let h, loop = null;
      while ((h = head.exec(win))) {
        let i = from + h.index + h[0].length, d = 1;
        for (; i < t.length && d; i++) { if (t[i] === '(') d++; else if (t[i] === ')') d--; }
        while (i < t.length && /\s/.test(t[i])) i++;
        if (t[i] !== '{') continue;
        const end = close(t, i, 20000);
        if (end > m.index) loop = { start: i, end };
      }
      if (!loop) continue;
      loops++;
      const body = t.slice(loop.start, loop.end + 1), rest = t.slice(m.index, loop.end + 1);
      if (/\.(d|dist|distance|px)\s*[<>]=?|Math\.min\s*\(/.test(body)) continue;
      if (!/\b(return|break)\b/.test(rest)) continue;
      out.push(`${p}:${t.slice(0, m.index).split('\n').length} a tap goes to the first layer in drawing order whose pick answers (${m[1]}.pick, then return inside the loop); ask every layer for its distance and give the tap to the nearest`);
    }
  }
  if (!loops) return { skip: taps && taps.truncated ? 'scripts that call .pick( were not all read (size or budget)' : 'no loop here asks layers to .pick( a tap' };
  if (taps.truncated && !out.length) return { skip: 'some scripts that call .pick( were not read; immunity is not established' };
  return out;
};
```

Dose
On every commit. The cure is in the dispatcher, not in each layer: every layer's pick returns its answer with the distance in pixels from the finger to what it drew (`d`), the dispatcher keeps the least (`if (!best || r.d < best.d)`) and acts after the loop. A layer that wants a wider reach than its mark may keep it; it then wins only when nothing drawn is nearer. A local deferral inside one layer (the train 4 fix, which consults two named substation layers) cures that pair and not the next layer drawn above another, so this rule still fires on such a tree until the dispatcher compares distances or the repository records a dated baseline in cvaa.json. Static and structural: it reads the loop that calls `.pick(`, it does not execute the page, so it cannot see a dispatcher written without a loop; a geometry check (what is under the finger at each height) belongs to the repository's own headless tests. Copies of code kept as evidence under SESSIONS/ in a link repository are records, not running code, and are not read.

Provenance
T01 (cosmic train/4-pre 8cfcb06, headless country-to-site journey, "2 FAILED", both the landmark tap) found it; Z1 fixed the pair in cosmic 5d8926e ("City Road tap at the whole country opened a solar farm 26.8 km away"). Disease 8 of neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/reports/VACCINES-1000.md, INDEX point 49; filed by lane C5 of orders/VACCINE-5.md on the owner's order of 6 December 2026, 21:11 ("ask 5x opus agents to assess it and implement it immediately").
