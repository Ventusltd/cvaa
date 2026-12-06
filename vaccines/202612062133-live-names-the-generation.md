---
vaccine: live-names-the-generation
generation: "202612062133"
dose: every-commit
---
Disease
A document calls a GridAtlas feature live, or places it in the live app, because it was seen in the source or in a preview generation. GridAtlas publishes many generations side by side (atlas/v/<generation>/) and a visitor sees only the one named by atlas/current.json, so a feature can be real, tested and filmed and still not be what a visitor sees.

Symptom
A line of Markdown or text that mentions GridAtlas (or cites a `GA <file>`) and asserts liveness (the label exists-live in brackets, "X went live", "X is in the live version", "the live GridAtlas has X") without naming the generation that was checked. Example: the 20,000 words of 6 December 2026 described GridAtlas's four-button dock, SatNav row and layer search under the label "exists (live)", citing GA atlas/modules/g204-compact-dock.js; the live generation 202611222343 has none of them (they are in preview generations from v9.204).

Antibody
```js
export default ({ liveLines }) => {
  const L = (liveLines && liveLines.lines) || [];
  const APP = /\bGridAtlas\b|\bGA\s+[\w./-]+\.(?:m?js|json|html|css)\b/;
  const CLAIM = /\bexists?\s*\(\s*live\s*\)|\b(?:is|are|now|already|went)\s+live\b|\b(?:exists?|is|are|has|have|carries|shows|reads)\b[^.;]{0,60}\b(?:in|on)\s+the\s+live\s+(?:GridAtlas|version|generation|composition|build|app|site)\b|\blive\s+(?:GridAtlas\s+|version\s+|generation\s+)?(?:has|have|shows|carries|reads)\b/i;
  const NEGATED = /\b(?:not|never|no longer|neither|nor)\b[^.;]{0,40}\blive\b|\b(?:confirm|check|verify|measure|test|repeat)\b[^.;]{0,30}\b(?:in|on)\s+the\s+live\b/i;
  const NAMED = /\b20\d{10}\b|current\.json@[0-9a-f]{7,40}\b|\bUNVERIFIED\b/;
  const about = L.filter(x => APP.test(x.text));
  if (!about.length) return { skip: liveLines && liveLines.truncated ? 'not every text file was read (size or line budget)' : 'no line here mentions GridAtlas beside the word live' };
  const out = [];
  for (const { path, line, text } of about) {
    const said = text.replace(/"[^"\n]*"|\u201c[^\u201d\n]*\u201d/g, ' ');
    if (!CLAIM.test(said) || NAMED.test(text) || NEGATED.test(said)) continue;
    out.push(`${path}:${line} says GridAtlas has something live without naming the live generation it checked (the 12 digits in atlas/current.json) or writing UNVERIFIED`);
  }
  if (liveLines.truncated && !out.length) return { skip: 'not every text file was read; immunity is not established' };
  return out;
};
```

Dose
On every commit of a document. A claim names the generation read from atlas/current.json at the time (for example 202611222343, the pointer on 6 December 2026), or cites the pointer at a commit (`atlas/current.json@98b5004c`), or is written UNVERIFIED. A feature seen only in a preview is written as such, with the preview's generation. The word "preview" does not excuse a line that also says live: that combination is the disease. The rule reads words, so it can be satisfied by naming a generation that was never checked; the claim then carries the number a reviewer can check, which is the point. Negated lines, instructions to check the live generation and words inside quotation marks (a review quoting the disease) are not claims, and neither are noun phrases such as a live address, a live pointer or a live probe: only an assertion that something is in, or went, live counts.

Provenance
V5's review of the 20,000 words (neural-link-between-agents SESSIONS/2026-12-05-EXPLORE-CODE-20/SWARM-20261206/reports/V5.md, finding 2, MUST CORRECT: W4 sections 3, 5 and 11 and journey J1); INDEX points 46 and 47. Disease 10 of reports/VACCINES-1000.md; filed by lane C5 of orders/VACCINE-5.md on the owner's order of 6 December 2026, 21:11 ("ask 5x opus agents to assess it and implement it immediately"). Sibling of live-means-read-back, which asks deploy records for a run id and a read-back URL; this one asks any document for the generation.
