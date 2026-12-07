---
vaccine: card-says-not-live
generation: "202612070044"
dose: every-commit
---
Disease
Drone View's cards for a substation or a line read like a live control-room display. The model is built from public data files and is not live telemetry, and below the whole-country view the cards said nothing about that. This was the case in live 7fde555, in 4c 52c91b4 and in train 5 42d85f6 (TF20, 7 December 2026). A model that does not say it is a model claims more than it is.

Symptom
In a tree that holds Drone View, the card text does not carry the words "Illustrative public-data model; not live.":
- in the substation and line card's source line (tools/explore/theme/pilot-grid.js, srcLine);
- or in the core's card (tools/explore/theme/pilot.js, showCard).

Antibody
```js
export default ({ droneView }) => {
  const D = droneView;
  if (!D || !D.tree) return { skip: 'no Drone View in this tree' };
  const n = D.notLive || {}, out = [];
  if (n.grid === false) out.push('tools/explore/theme/pilot-grid.js: the substation and line card (srcLine) does not say "Illustrative public-data model; not live."');
  if (n.core === false) out.push('tools/explore/theme/pilot.js: the core card (showCard) does not say "Illustrative public-data model; not live."');
  return out;
};
```

Dose
Run on every commit. The words are checked in the source. That a card shows them at every height is TF20's headless test, headless/test_card_not_live.mjs.

Status on 7 December 2026: it runs tonight. It is red on train/4c-pre and train/5-pre until TF20's package lands: pkg/TF20 7c8c3ea, and /tmp/vk/build/TF20/HUNKS/pilot.js.diff for the core card.

Provenance
TF20's proposal 2 to IG4 (7 December 2026; SW/context/honesty-and-tone.md). Owner addendum 39 (neutral, factual tone) and VR-1 part B (honesty labels). Filed by IG4.
