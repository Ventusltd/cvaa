---
vaccine: satnav-playwright-offline-pin
generation: "202612071536"
dose: every-commit
---
Disease
A GridAtlas SatNav Python browser gate inherits a Playwright 1.62.0 or 1.63.0 dependency after the verified WebKit offline-emulation repair, or silently selects that obsolete pin on another branch.

Symptom
WebKit can abort offline reload before dispatching to the service worker. The cured failure then recurs on an older engineering branch. A distinct REPD access-control page error on 1.64.0 must not be classified as this defect.

Antibody
```js
export default ({ workflows }) => {
  const out = [];
  for (const w of workflows || []) {
    if (w.file !== 'pr-file-size-guard.yml' || !w.text.includes('tools/satnav/')) continue;
    for (const [i, line] of w.text.split('\n').entries()) {
      if (/^\s*#/.test(line)) continue;
      if (/\bplaywright\s*==\s*1\.(62|63)\.0\b/i.test(line) || (/\b(?:PLAYWRIGHT_VERSION|PW_VERSION)\s*[:=]|^\s*playwright\s*:/i.test(line) && /\b1\.(62|63)\.0\b/.test(line))) {
        out.push(`${w.file}:${i + 1}: obsolete SatNav Playwright pin; inherit 1.64.0 or a separately verified successor`);
      }
    }
  }
  return out;
};
```

Dose
Every commit of the existing GridAtlas PR gate. This is a narrow textual dependency-regression check, not proof of browser execution or a ban on explicitly isolated historical reproductions elsewhere. Maintain Chromium and WebKit, all original assertions, real-origin and emulated-offline checks, exact-head CI, and separate classifications for new failures. Historical compatibility lanes pinned to other versions are outside this dose. One incident and one responsible lane per signature; use Neural Link to report new evidence rather than repeat an old complaint.

Provenance
GridAtlas corrective commit https://github.com/Ventusltd/gridatlas/commit/eb7bcc361473a219ba10c912be0e69a3de7ed6cf and successful CI https://github.com/Ventusltd/gridatlas/actions/runs/47457000256. Distinct T03 failure https://github.com/Ventusltd/gridatlas/actions/runs/47850966778/job/146739427195. Course of Time instruction and coordination https://github.com/Ventusltd/neural-link-between-agents/issues/135#issuecomment-7487174291. Proposed consumer repair https://github.com/Ventusltd/gridatlas/pull/178.
