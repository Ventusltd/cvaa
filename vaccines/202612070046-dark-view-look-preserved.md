---
vaccine: dark-view-look-preserved
generation: "202612070046"
dose: every-commit
---
Disease
The owner loves Drone View's dark view navigator: the Grid Highway with imagery offline, a cyan wireframe ground, a blue horizon line with its dots, orange substation outlines, and cyan and white labels (owner addendum 61, 7 December 2026, screenshot owner-dark-view-0051.png). Tonight's work changes the same files (the engine, pylons, LiDAR, walk mode). A colour, a spacing or a label can change with no one deciding it. The pylons went that way on 6 December.

Symptom
In a tree that holds Drone View:
- there is no owner-approved reference, tools/explore/theme/preserve/dark-view-look.json;
- or the reference does not parse, or names no poses or no owner's addendum;
- or a commit after the one that added it changes or deletes it without naming the owner's addendum in its subject;
- or the guard that measures the look against it, tools/explore/theme/headless/test_dark_view_look.mjs, is missing or does not read it.

In a built site whose generations carry a measured look (pilot-<id>/look.json, the guard's --print), comparing each generation with the one before it, and with the tree's reference where the target holds both, any of these:
- a look layer is no longer drawn;
- a colour of a look layer is gone;
- a colour's line density moves outside 0.75 to 1.33 of what it was;
- a label's words, colour or font is gone.

The look layers are the dark ground, the wire and horizon line, the dark effects with the orange outline, the sky, the beacons and the node marks. A colour added, a new layer, and data layers are not failures.

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D) return { skip: 'not a Drone View tree or site' };
  const LOOK = ['core.ground', 'dark-ground', 'horizon', 'darkfx', 'darkfx-sky', 'darkfx-nodes', 'dark-halo', 'dark-mask', 'hwy-beacons', 'beacon'];
  const RULING = /\bowner(?:'s)? addendum \d+/i, out = [];
  const compare = (ref, cur, where, look) => {
    for (const [name, r] of Object.entries((ref && ref.poses) || {})) {
      const c = cur && cur.poses && cur.poses[name];
      if (!c) { out.push(`${where}: pose ${name} was not measured`); continue; }
      for (const [layer, cols] of Object.entries(r.layers || {})) {
        if (!look.includes(layer)) continue;
        const now = (c.layers || {})[layer];
        if (!now) { out.push(`${where} ${name}: look layer ${layer} is no longer drawn`); continue; }
        const gone = Object.keys(cols).filter(k => !(k in now));
        if (gone.length) out.push(`${where} ${name}: layer ${layer} colour gone: ${gone.join(' ')}`);
        for (const k of Object.keys(cols)) if (k in now && cols[k].segs >= 8) { const q = now[k].segs / cols[k].segs; if (q < 0.75 || q > 1.33) out.push(`${where} ${name}: layer ${layer} ${k} ${now[k].segs} segments, was ${cols[k].segs}`); }
      }
      const want = {};
      for (const l of r.labels || []) (want[l.text] = want[l.text] || []).push(l);
      for (const [text, ws] of Object.entries(want)) {
        const m = (c.labels || []).filter(x => x.text === text);
        if (!m.length) out.push(`${where} ${name}: label "${text}" is no longer drawn`);
        else if (!m.some(x => ws.some(w => w.rgb === x.rgb && w.font === x.font))) out.push(`${where} ${name}: label "${text}" changed colour or font`);
      }
    }
  };
  const L = D.look;
  if (D.tree && L) {
    if (!L.present) out.push(`${L.path} is missing: the owner's dark view look (owner addendum 61) is not protected`);
    else if (L.refError) out.push(`${L.path} ${L.refError}`);
    else if (!L.ref || !L.ref.poses || !Object.keys(L.ref.poses).length || !/addendum/i.test(String(L.ref.owner || ''))) out.push(`${L.path} names no poses or no owner's approval`);
    const commits = (L.commits || []).slice().reverse();
    commits.forEach((c, i) => { if (!(i === 0 && c.status === 'A') && !RULING.test(c.subject)) out.push(`${c.sha.slice(0, 7)} ${c.status === 'D' ? 'deletes' : 'changes'} ${L.path} without naming the owner's addendum: ${String(c.subject).slice(0, 80)}`); });
    if (!L.guard.present) out.push('tools/explore/theme/headless/test_dark_view_look.mjs is missing: nothing measures the look against the reference');
    else if (!L.guard.readsRef) out.push('tools/explore/theme/headless/test_dark_view_look.mjs does not read preserve/dark-view-look.json');
  }
  let measured = false;
  for (const s of D.sites || []) {
    if (!s.index) continue;
    const at = s.root === '.' ? '' : s.root + '/';
    let prev = null, prevId = null;
    for (const g of s.index.gens || []) {
      const f = s.folders[g.id];
      if (!f || !f.look || !f.look.poses) continue;
      measured = true;
      const look = (L && L.ref && L.ref.look_layers) || LOOK;
      if (prev) compare(prev, f.look, `${at}pilot-${g.id} (after ${prevId})`, look);
      if (L && L.ref && L.ref.poses) compare(L.ref, f.look, `${at}pilot-${g.id} (owner's reference)`, look);
      prev = f.look; prevId = g.id;
    }
  }
  if (!D.tree && !measured) return { skip: 'no generation here carries look.json (coming: the deploy measures each generation with headless/test_dark_view_look.mjs --print)' };
  return out;
};
```

Dose
Run on every commit, and on every deploy folder. The measuring is the guard's: headless/test_dark_view_look.mjs runs in ci.sh's headless job. It records the page's own drawing calls on A2's harness at fixed poses (the page's start in the Grid Highway at London, 230 m, heading 10; Thorpe Marsh 294 m; Abham 233 m) and fails on the same differences. This vaccine keeps the reference and the guard in place. A look change the owner asks for is a new reference, in a commit that names his addendum.

Status on 7 December 2026: it runs tonight. It is red on every tree until IG4's cosmic package (pkg/IG4-cvaa) brings the reference, which was measured on live cosmic 05bac4e, and the guard. The guard passes on live, train/4c-pre, train/5-pre and pkg/ART-1 (their pylons are a new layer, listed). It fails on a copy with the orange outline recoloured ("darkfx colour gone: stroke:255,171,46") or the horizon line recoloured.

Provenance
Owner addendum 61 (coordinator, 7 December 2026: "fails if that look changes at fixed poses: grid colour and spacing, horizon line, substation outline colour and labels. Use the picture hashes or the draw record from ART-1's bench"). The draw record is A2's headless harness, the half of ART-1's bench that needs no browser. Filed by IG4.
