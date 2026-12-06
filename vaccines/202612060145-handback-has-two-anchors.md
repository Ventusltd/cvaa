---
vaccine: handback-has-two-anchors
generation: "202612060145"
dose: every-loop
---
Disease
A hand-back sits in a local outbox that nobody relays. The sender believes it has reported; the receiver never sees it; the relay reports clean because it measures only what it posted.

Symptom
In SESSIONS/<session>/RELAY-LOG.md, a relayed message id with no issue comment link beside it; or a sender whose messages are carried in CARRY/OUTBOX-SNAPSHOT/ (or outbox/) but who never appears in the relay log. On 5 December 2026 the relay stopped at 16:00Z and 36 outbox files existed only in /tmp until 21:38Z.

Antibody
```js
export default ({ sessions }) => {
  const src = (sessions && sessions.sources) || {};
  const logs = Object.entries(src).filter(([p]) => /(^|\/)SESSIONS\/[^/]+\/RELAY-LOG\.md$/.test(p));
  if (!logs.length) return { skip: 'no SESSIONS/<session>/RELAY-LOG.md here' };
  const out = [];
  for (const [p, text] of logs) {
    const dir = p.slice(0, p.lastIndexOf('/') + 1);
    text.split('\n').forEach((line, i) => {
      if (/\|\s*[0-9a-f]{16}\s*(\||$)/.test(line) && !/issues\/\d+#issuecomment-\d+/.test(line) && !/WITHHELD/i.test(line))
        out.push(`${p}:${i + 1} relays a message id without the issue comment that carries it`);
    });
    const senders = Object.keys(src).filter(q => q.startsWith(dir) && /\/(CARRY\/OUTBOX-SNAPSHOT|outbox)\/[A-Z][A-Z0-9-]*\.md$/.test(q)).map(q => q.slice(q.lastIndexOf('/') + 1, -3));
    for (const s of senders) if (!text.includes(s)) out.push(`${p} has no relay line for ${s}, whose hand-backs are carried in the session folder; report the relay as stale, not clean`);
  }
  return out;
};
```

Dose
On every relay round. A message counts as handed back only with both anchors: the relay-log line and the comment id. A round that cannot show both reports the relay as stale. Applies to repositories that keep multi-agent session records under SESSIONS/<session>/; elsewhere the antibody reports a skip, never immune.

Provenance
Proposed as V2 by KEEPSAKE-08 (continuity guardian) in neural-link-between-agents@19cc445 SESSIONS/2026-12-05-EXPLORE-CODE-20/CONTINUITY.md section 8 (continuity cycle 01:29Z, 6 December 2026). Filed on the owner's decision: the owner of Ventus Ltd answered "Yes, file" for V1 to V10 in chat on 6 December 2026 at 01:34 Europe/London (01:34Z); filed by CORBEL-29, the owner-decisions agent of that session. Derived from the cvaa rules neural-link-post-reads-the-file (a post must carry the file) and observed-before-asserted.
