---
vaccine: drone-state-generated
generation: "202612070038"
dose: every-commit
---
Disease
What Drone View has live, previewed and kept was written by hand in trains/, LIVE-LOG.md and STATUS.md. Each agent's account drifted from the tree, and from the others. GridAtlas generates STATE.md from the tree with one command, and its handover proves that the file matches.

Symptom
In a cosmic tree that has the pointer tools/explore/theme/pilot-live.json:
- there is no generated state file (tools/explore/theme/pilot-state.md, GV1's name);
- or the state file does not name the generation the pointer names;
- or the state file does not say it is generated, and by which command (drone_seal.py state, or a line starting "Generated").

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.tree) return { skip: 'no Drone View in this tree' };
  const P = D.pointer;
  if (!P) return { skip: 'no pointer yet (tools/explore/theme/pilot-live.json, GV1); the state is still hand-written in trains/ and STATUS.md' };
  if (P.error) return [`tools/explore/theme/pilot-live.json ${P.error}`];
  const st = (D.state || [])[0];
  if (!st) return [`tools/explore/theme/pilot-live.json names ${P.generation} but there is no generated state file (tools/explore/theme/pilot-state.md)`];
  const out = [];
  if (P.generation && !st.head.includes(P.generation)) out.push(`${st.path} does not name the live generation ${P.generation} the pointer names: it is stale`);
  if (!/drone_seal\.py state|^\s*(?:<!--\s*)?generated\b/im.test(st.head)) out.push(`${st.path} does not say it is generated, or by which command`);
  return out;
};
```

Dose
Run on every commit. This vaccine checks that the state file agrees with the pointer. Re-rendering the file and comparing it byte for byte is the command's own --check mode (drone_seal.py state --check, which writes nothing). ci.sh runs that check once GV1 lands. The self-test is GA-S1's: write "DELIBERATELY WRONG" into the file and require red.

Status on 7 December 2026: coming. It skips until GV1's pointer and state land (pkg/GV1).

Provenance
GRIDATLAS-WAY.md rule 8, from lesson GA-S1 (AGENTS.md, STATE.md and tools/scope/loop.mjs: "state --stdout exactly matches STATE.md"). GridAtlas's form of the rule is the vaccine derived-state-not-authored. GV1's drone_seal.py (STATE_REL tools/explore/theme/pilot-state.md). Filed by IG4 on owner addendum 54.
