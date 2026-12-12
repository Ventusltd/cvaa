---
vaccine: entry-link-follows-the-pointer
generation: "202612121625"
dose: every-deploy
---
Disease
A front door to the app (a homepage card, a launcher, a README "open the app" link) keeps pointing at a dated build folder after the live pointer has moved on. Releases go out, the checks pass, and the person who taps the card still gets the old build, so a field report cannot say which build was tested.

Symptom
In a repository with a live pointer (atlas/current.json), a link in index.html or in a Markdown, text or script file outside atlas/v/ and atlas/releases/ that opens atlas/v/<12 digits>/ for a generation other than the pointer's, on a line that does not say preview, archive, previous, history, rollback or candidate.

Antibody
```js
export default ({ pointer, files, loops }) => {
  const src = { ...(((loops && loops.sources) || {})) };
  if (files && files.index) src['index.html'] = files.index;
  const linked = Object.entries(src).some(([p, t]) => !/(^|\/)(fixtures?|__fixtures__)\//.test(p) && !/^atlas\/(v|releases|manifests)\//.test(p) && /atlas\/v\/\d{12}\//.test(t));
  if (!pointer || !pointer.generation) return linked ? { skip: 'links open dated GridAtlas builds but this tree has no live pointer (atlas/current.json) to compare them with' } : [];
  const live = String(pointer.generation);
  const LINK = /atlas\/v\/(\d{12})\//g;
  const SAYS = /preview|archive|previous|history|rollback|candidate|superseded|older/i;
  const out = [];
  for (const [p, text] of Object.entries(src)) {
    if (/(^|\/)(fixtures?|__fixtures__)\//.test(p) || /^atlas\/(v|releases|manifests)\//.test(p) || /(^|\/)(tools\/proofs|tests?)\//.test(p) || /\.(test|spec)\.[cm]?[jt]s$/.test(p)) continue;
    if (!/(^|\/)(index\.html|README\.md)$/.test(p) && !/\.(md|txt|html)$/.test(p)) continue;
    text.split('\n').forEach((line, i) => {
      for (const m of line.matchAll(LINK)) if (m[1] !== live && !SAYS.test(line)) out.push(`${p}:${i + 1} opens generation ${m[1]} but the live pointer is ${live}; point it at the live route or label it a preview`);
    });
  }
  if (loops && loops.truncated && !out.length) return { skip: 'not every text file was read; immunity is not established' };
  return out;
};
```

Dose
On every deploy and on every pointer move. The release that moves the pointer also moves every entry link, or labels the link a preview. For an entry that lives in another repository (the homepage), that repository declares the generation it opens and this check runs there with the pointer read from the app.

Provenance
CC-001 / Course of Time, 12 December 2026. G01 (checkpoints RELEASE.md section B) found the homepage card opening atlas/v/202612040127 (the 4 December build) while atlas/current.json named 202612120208 (V9.216.6); the handset that showed "Route unavailable" may have run either. Filed by K01 (estate guardian) on the owner's instruction of 12 December 2026, 16:18 UK time.
