// K01 draft, 12 December 2026: diseased and healthy fixtures for the eight CC-001 vaccines.
// Used by tools/selftest.mjs: DISEASED_CC001 seeds join its DISEASED table; HEALTHY_CC001 must stay immune or skip.
// The code snippets are the real GridAtlas lines that carried each disease (public repository, candidate 26ebdf46).
const SNAP_TEST_HAPPY = `import assert from 'node:assert/strict';
import { snapWalkingSegment } from './cc001-walking-segment-snap.mjs';
const mid = (a, b) => lerp(a, b, 0.5);
const fix = { latitude: 51.7454735, longitude: -1.2904682, accuracy: 4 };
assert.equal(snapWalkingSegment(lerp(A, B, 0.5), g).key, 'way:1');
assert.equal(snapWalkingSegment(lerp(C, D, 0.5), g).key, 'way:2');
`;
const SNAP_TEST_REAL = SNAP_TEST_HAPPY + `
// common-case: ambiguous-segment-snap  (on the path, 2 m from a shape point, 12 m accuracy)
const near = { latitude: 51.74551, longitude: -1.29041, accuracy: 12 };
assert.equal(snapWalkingSegment(offset(lerp(A, B, 0.9), 4), g).key, 'way:1'); // 4 m off the line, near a vertex
`;
const CUE_TEST_STILL = `import assert from 'node:assert/strict';
// walking route: the turn cue appears
const samples = [{ latitude: 51.7501, longitude: -1.2601, accuracy: 10 }, { latitude: 51.7501, longitude: -1.2601, accuracy: 10 }];
assert.match(banner(samples), /Turn right/);
`;
const RN16_LATCH = `export function createRecovery({provider,maxAttempts=3}={}){
 let attempts=0,terminal=false;
 function setJourney(m,t){revision++;invalidate('ready');attemptAt=-Infinity;attempts=0;terminal=false;}
 async function requestRoute(t){
  attemptAt=t;attempts++;clearRoute();status='routing';
  const result=await provider.route(req);
   if(result?.terminal===true){terminal=true;invalidate('unavailable');return;}
 }
}
`;
const G03W04_CLOSED = RN16_LATCH
  .replace("if(result?.terminal===true){terminal=true;", "if(result?.terminal===true){if(!['origin-no-eligible-segment-within-10m','origin-ambiguous-segment-snap'].includes(result.reason))terminal=true;")
  .replace("status='routing';", "status='routing';\n  // accepted route below resets the budget\n  if(accepted){\n    attempts=0;\n  }");
const SNAP_GUARD = `export function snapWalkingSegment(location,graph){
  if(!ranked.length)return {reason:'no-eligible-segment-within-10m'};
  if(ranked.length>1&&ranked[1].distance-ranked[0].distance<=3)return {reason:'ambiguous-segment-snap'};
  return ranked[0];
}
`;
const CARTRIDGE_SAME_WORDS = `void async function(){
  if (result.reason === 'footpath-data-unavailable') routerPromise = null;
  clearRoute('unavailable');render();return;
  if (!coverage) {clearRoute('unavailable');render();return;}
  if (coordinates.length > 20_000) {clearRoute('unavailable');render();return;}
  if (request === revision) {clearRoute('unavailable');render();}
}();
`;
const CARTRIDGE_CAUSES = CARTRIDGE_SAME_WORDS.replace(/clearRoute\('unavailable'\)/g, (m, i) => `clearRoute('unavailable', cause${i})`);
const BRANCH_JOB = `name: PR gate
on:
  pull_request:
permissions:
  contents: read
jobs:
  cc001-walking-segment-browser:
    if: github.event.pull_request.head.ref == 'engineering/cc001-rn16-current-origin' || github.event.pull_request.head.ref == 'engineering/cc001-walking-segment-snap'
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    steps:
      - run: node tools/proofs/202612121038-satnav-start-walk.proof.mjs
`;
const DIFF_JOB = BRANCH_JOB.replace(/    if: .*\n/, "    if: needs.discover.outputs.generation != ''\n");
const POINTER = JSON.stringify({ generation: '202612120208', cartridges: [], cartridge_order: [] });

export const DISEASED_CC001 = {
  'walking-fixtures-leave-the-happy-path': w => { w('tools/satnav/regional/cc001-walking-segment-snap.test.mjs', SNAP_TEST_HAPPY); w('tools/proofs/cc001-turn-cue.test.mjs', CUE_TEST_STILL); },
  'refusal-final-only-by-closed-list': w => w('tools/satnav/line/orient16-recovery-safe-rn16.mjs', RN16_LATCH),
  'retry-budget-restored-on-success': w => w('tools/satnav/line/orient16-recovery-safe-rn16.mjs', RN16_LATCH),
  'guard-tested-on-the-common-case': w => { w('tools/satnav/regional/cc001-walking-segment-snap.mjs', SNAP_GUARD); w('tools/satnav/regional/cc001-walking-segment-snap.test.mjs', SNAP_TEST_HAPPY); },
  'each-failure-names-its-cause': w => w('atlas/modules/202612121038-satnav-start-walk.js', CARTRIDGE_SAME_WORDS),
  'entry-link-follows-the-pointer': w => { w('atlas/current.json', POINTER); w('README.md', '# GridAtlas\n\n[Open the app](https://example.invalid/gridatlas/atlas/v/202612040127/)\n'); },
  'gate-not-keyed-to-a-branch-name': w => w('.github/workflows/pr-gate.yml', BRANCH_JOB),
  'remote-module-carries-its-hash': w => w('tools/satnav/regional/cc001-walking-pilot-segment-candidate.mjs', "export async function load(){\n      const {default: proj4} = await import('https://cdn.jsdelivr.net/npm/proj4@2.23.0/+esm');\n}\n"),
};
export const HEALTHY_CC001 = {
  'walking-fixtures-leave-the-happy-path': w => w('tools/satnav/regional/cc001-walking-segment-snap.test.mjs', SNAP_TEST_REAL),
  'refusal-final-only-by-closed-list': w => w('tools/satnav/line/orient16-recovery-safe-g03w04.mjs', G03W04_CLOSED),
  'retry-budget-restored-on-success': w => w('tools/satnav/line/orient16-recovery-safe-g03w04.mjs', G03W04_CLOSED),
  'guard-tested-on-the-common-case': w => { w('tools/satnav/regional/cc001-walking-segment-snap.mjs', SNAP_GUARD); w('tools/satnav/regional/cc001-walking-segment-snap.test.mjs', SNAP_TEST_REAL.replace('// common-case: ambiguous-segment-snap', '// common-case: ambiguous-segment-snap\n// common-case: no-eligible-segment-within-10m')); },
  'each-failure-names-its-cause': w => w('atlas/modules/202612121559-satnav-start-walk.js', CARTRIDGE_CAUSES),
  'entry-link-follows-the-pointer': w => { w('atlas/current.json', POINTER); w('README.md', '# GridAtlas\n\n[Open the app](https://example.invalid/gridatlas/atlas/v/202612120208/)\n\nPreview of the candidate: atlas/v/202612121038/\n'); },
  'gate-not-keyed-to-a-branch-name': w => w('.github/workflows/pr-gate.yml', DIFF_JOB),
  'remote-module-carries-its-hash': w => w('tools/satnav/regional/cc001-walking-pilot-segment-k01.mjs', "export async function load(){\n      const {default: proj4} = await import(new URL('../vendor/proj4-2.23.0.mjs', import.meta.url));\n}\n"),
};
