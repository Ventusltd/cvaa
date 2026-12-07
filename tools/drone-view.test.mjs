// cvaa/tools/drone-view.test.mjs: the Drone View vaccines (GRIDATLAS-WAY.md rules 1 to 8, and H1's two proposals),
// each immune on a clean scratch Drone View tree and site, and each turned red by one deliberate break in a copy.
//   node tools/drone-view.test.mjs            (needs node and git; no network; about a minute)
// A clean fixture: a cosmic-shaped tree (tools/explore/theme/pilot.html, pilot-pylons.js with lattice() and attach(),
// the pointer pilot-live.json and its generated pilot-state.md, a deploy workflow gated by ci.sh, a browser workflow in
// WebKit and Chromium at 390x844) with git history, and a built site under _site/explore-code/ with two generations,
// each sealed with a manifest.json and drawn counts, hashed the way tools/explore/ci/drone_fast.py hashes them.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const here = dirname(dirname(fileURLToPath(import.meta.url)));
const VACCINES = ['drone-live-equals-pointer', 'drone-generations-immutable', 'drone-rollback-is-a-pointer-move', 'drone-gate-before-deploy',
  'drone-no-test-weakened', 'drone-pylon-art-preserved', 'drone-phone-proof-two-engines', 'drone-preview-boots-from-own-link',
  'drone-state-generated', 'preservation-manifest', 'rule-filter-empties-real-data', 'drone-ground-not-black', 'drone-labels-stay',
  'terrain-unknown-never-zero', 'card-says-not-live', 'model-provenance-tag', 'dark-view-look-preserved', 'pylon-positions-said-estimated'];
const EXTRA_BREAKS = ['dark-view-look-preserved#site'];   // a second break for a vaccine with a tree half and a site half
const w = (root, p, s) => { mkdirSync(join(root, p, '..'), { recursive: true }); writeFileSync(join(root, p), s); };
const sha = b => createHash('sha256').update(b).digest('hex');
const git = (root, ...a) => execFileSync('git', a, { cwd: root, stdio: 'pipe' }).toString();
const commit = (root, msg) => { git(root, 'add', '-A'); git(root, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', msg); };
const files = dir => { const out = []; const walk = r => { for (const f of readdirSync(join(dir, r || '.'))) { const p = r ? `${r}/${f}` : f; statSync(join(dir, p)).isDirectory() ? walk(p) : out.push(p); } }; walk(''); return out; };
const cmp = (a, b) => { const A = a.split('/'), B = b.split('/'); for (let i = 0; i < Math.min(A.length, B.length); i++) if (A[i] !== B[i]) return A[i] < B[i] ? -1 : 1; return A.length - B.length; };
const digest = dir => { const h = createHash('sha256'); for (const f of files(dir).sort(cmp)) h.update(f + '\0' + sha(readFileSync(join(dir, f))) + '\n'); return h.digest('hex'); };

const A = '202612062330-aaaaaaa', B = '202612070010-bbbbbbb';
const NOTLIVE = 'Illustrative public-data model; ' + 'not live.';
const READ = 'P.gro' + 'und(lat, lon)', PROV = 'pr' + 'ov: ';
const T = 'tools/explore/theme';
const LOOKREC = { poses: { start: { layers: { horizon: { 'stroke:156,219,255': { calls: 9, segs: 259 }, 'stroke:150,225,255': { calls: 1, segs: 64 } }, darkfx: { 'stroke:255,171,46': { calls: 1, segs: 11 } } },
  labels: [{ text: 'London', rgb: '0,255,255', font: '700 Npx ui-monospace' }, { text: 'Leicester Square Substation', rgb: '255,255,255', font: '600 Npx ui-monospace' }] } } };
const PYLONS = `(function () {\n  var P = window.PILOT; if (!P) return;\n  var LABEL = 'Pylons stand at the mapped points of overhead lines, at estimated positions';\n  var NOTE = 'Pylons stand at the mapped points: estimated positions, not surveyed.';\n  var layer = { id: 'pylons', title: 'Pylons at the mapped points (estimated positions)' };\n  function lattice(g) { var S = []; return S; }\n  function attach(g) { var Q = []; return Q; }\n` +
  `  function shape(kind) { var g = {}, S = [];\n    lattice(g).forEach(function (s) { S.push(s); });\n    return S; }\n  P.pylons = { shape: shape };\n})();\n`;
const GATE_WF = `name: explore-code\non: push\npermissions:\n  contents: read\njobs:\n  gate:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: tools/explore/theme/ci.sh .\n` +
  `  build:\n    needs: gate\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/upload-pages-artifact@v3\n` +
  `  deploy:\n    needs: [gate, build]\n    if: always() && needs.build.result == 'success'\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/deploy-pages@v4\n`;
const BROWSER_WF = `name: drone-view-browser\non: push\njobs:\n  phone:\n    strategy:\n      matrix:\n        engine: [chromium, webkit]\n    steps:\n` +
  `      - run: python3 -m pytest -q tools/explore/theme/test_pilot_tiles.py --browser \${{ matrix.engine }} --viewport 390x844\n      - run: npx playwright install\n`;

function makeGeneration(ec, id, commitSha, extra, prevId, removed = [], rulings = {}, drawn = { 'thorpe-marsh/pylons': 153, 'thorpe-marsh/labels': 12, ground: { 'thorpe-marsh-233m': { dark_fraction: 0.08 } } }) {
  const d = join(ec, `pilot-${id}`);
  w(d, 'index.html', `<!doctype html><script src="pilot.js"></script><script src="pilot-pylons.js"></script>`);
  w(d, 'pilot.js', `// core ${id}\n`);
  w(d, 'pilot-pylons.js', PYLONS);
  for (const [f, t] of Object.entries(extra)) w(d, f, t);
  w(d, 'build.json', JSON.stringify({ sha: commitSha, built_utc: '2026-12-07T00:10:00Z' }));
  w(d, 'drawn.json', JSON.stringify(drawn));
  w(d, 'look.json', JSON.stringify(LOOKREC));
  const fl = {}; for (const f of files(d)) fl[f] = sha(readFileSync(join(d, f)));
  const cart = Object.keys(fl).filter(f => /^pilot-.*\.js$/.test(f)).map(f => ({ file: f, sha256: fl[f] }));
  w(d, 'manifest.json', JSON.stringify({ schema: 'drone-view.generation-manifest.v1', generation: id, files: fl, cartridges: cart,
    changes: { inherits: prevId, removed, rulings } }));
  return { id, sha: commitSha, digest: digest(d) };
}

function clean() {
  const root = mkdtempSync(join(tmpdir(), 'cvaa-dv-'));
  git(root, 'init', '-q');
  w(root, 'README.md', '# scratch Drone View tree');
  w(root, `${T}/pilot.html`, '<script src="pilot.js"></script><script src="pilot-pylons.js"></script>');
  w(root, `${T}/pilot-pylons.js`, PYLONS);
  w(root, `${T}/pilot-grid.js`, `function srcLine(kind) { return '<p>Source: GridAtlas. ${NOTLIVE}</p>'; }\n`);
  w(root, `${T}/pilot.js`, `function showCard(h) { return h + '<p>${NOTLIVE}</p>'; }\nfunction groundOr(lat, lon) { var g = ${READ}; return g == null ? null : g; }\n`);
  w(root, `${T}/grid-engine.mjs`, `export const block = { kind: 'pylon', ${PROV}'procedural' };\n`);
  w(root, `${T}/test_pilot_pylons.py`, 'def test_count():\n    n = 153\n    assert n >= 100\n');
  w(root, `${T}/ci_cvaa_baseline.tsv`, 'trillion-loop\t34\tx\ty\n');
  w(root, `${T}/test_pilot_tiles.py`, '# the ground is never black: a failed tile shows the offline ground\ndef test_ground():\n    assert 1\n');
  w(root, '.github/workflows/explore-code.yml', GATE_WF);
  w(root, '.github/workflows/drone-view-browser.yml', BROWSER_WF);
  commit(root, 'base');
  w(root, `${T}/preserve/dark-view-look.json`, JSON.stringify({ schema: 'drone-view.dark-view-look.v1', owner: 'owner addendum 61', ...LOOKREC }));
  w(root, `${T}/headless/test_dark_view_look.mjs`, `// compares the record with preserve/dark-view-look.json\n`);
  commit(root, 'Drone View: the owner\'s dark view look, kept (owner addendum 61)');
  w(root, `${T}/test_pilot_pylons.py`, 'def test_count():\n    n = 153\n    assert n >= 120\n');   // a stricter bound: never a finding
  w(root, `${T}/ci_cvaa_baseline.tsv`, 'trillion-loop\t30\tx\ty\n');                          // a ratchet that fell
  commit(root, 'tests: stricter');
  const ec = join(root, '_site/explore-code');
  const ga = makeGeneration(ec, A, 'a'.repeat(40), { 'pilot-grid.js': 'grid A' }, null);
  const gb = makeGeneration(ec, B, 'b'.repeat(40), { 'pilot-grid.js': 'grid B', 'pilot-words.js': 'words' }, A);
  cpSync(join(ec, `pilot-${B}`), join(ec, 'pilot'), { recursive: true });
  w(ec, 'pilot-generations.json', JSON.stringify({ schema: 'explore-pilot-generations-v1', live: B, preview: null, generations: [ga, gb] }));
  commit(root, 'site: two generations published');
  const man = readFileSync(join(ec, `pilot-${B}`, 'manifest.json'));
  const mj = JSON.parse(man);
  w(root, `${T}/pilot-live.json`, JSON.stringify({ generation: B, previous_generation: A, manifest_sha256: sha(man),
    cartridges: Object.fromEntries(mj.cartridges.map(c => [c.file, { sha256: c.sha256 }])) }));
  w(root, `${T}/pilot-state.md`, `<!-- generated by drone_seal.py state -->\n# Drone View state\nLive: ${B}\n`);
  commit(root, 'Drone View: go live on ' + B);
  return root;
}

function run(root) {
  const out = join(root, '..', `${root.split('/').pop()}.json`);
  const r = spawnSync(process.execPath, [join(here, 'inoculate.mjs'), root, '--no-write', '--json'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const line = (r.stdout || '').split('\n').find(l => l.startsWith('{"schema":"cvaa.run.v1"'));
  if (!line) throw new Error('inoculate gave no result: ' + (r.stderr || '').slice(0, 400));
  writeFileSync(out, line);
  return Object.fromEntries(JSON.parse(line).results.map(x => [x.vaccine, x]));
}

const ec = root => join(root, '_site/explore-code');
const reindex = (root, f) => { const p = join(ec(root), 'pilot-generations.json'); const j = JSON.parse(readFileSync(p, 'utf8')); f(j); writeFileSync(p, JSON.stringify(j)); };
// one deliberate break per vaccine, applied to a copy of the clean fixture
const BREAKS = {
  'drone-live-equals-pointer': r => writeFileSync(join(ec(r), 'pilot', 'pilot-grid.js'), 'grid B, one byte changed!'),
  'drone-generations-immutable': r => writeFileSync(join(ec(r), `pilot-${A}`, 'pilot-grid.js'), 'grid A edited after publication'),
  'drone-rollback-is-a-pointer-move': r => { w(r, `${T}/pilot-live.json`, JSON.stringify({ generation: A, previous_generation: B })); w(r, `${T}/pilot-pylons.js`, PYLONS + '// and a code change\n'); w(r, `${T}/pilot-state.md`, `<!-- generated by drone_seal.py state -->\nLive: ${A}\n`); commit(r, 'roll back and change code in the same commit'); },
  'drone-gate-before-deploy': r => { w(r, '.github/workflows/explore-code.yml', GATE_WF.replace('tools/explore/theme/ci.sh .', 'tools/explore/theme/ci.sh . || true')); },
  'drone-no-test-weakened': r => { w(r, `${T}/test_pilot_pylons.py`, 'def test_count():\n    n = 153\n    assert n >= 10\n'); commit(r, 'tests: make it pass'); },
  'drone-pylon-art-preserved': r => w(r, `${T}/pilot-pylons.js`, PYLONS.replace(/function attach[^\n]*\n/, '')),
  'drone-phone-proof-two-engines': r => w(r, '.github/workflows/drone-view-browser.yml', BROWSER_WF.replace('[chromium, webkit]', '[chromium]')),
  'drone-preview-boots-from-own-link': r => { const p = join(ec(r), `pilot-${A}`, 'index.html'); writeFileSync(p, readFileSync(p, 'utf8') + '<script src="/explore-code/pilot/pilot.js"></script>'); reindex(r, j => { const d = join(ec(r), `pilot-${A}`); j.generations[0].digest = digest(d); }); },
  'drone-state-generated': r => w(r, `${T}/pilot-state.md`, `<!-- generated by drone_seal.py state -->\nLive: ${A}\n`),
  'preservation-manifest': r => { const p = join(ec(r), `pilot-${B}`, 'manifest.json'); const m = JSON.parse(readFileSync(p, 'utf8')); m.changes.removed = ['pilot-pylons.js']; writeFileSync(p, JSON.stringify(m)); },
  'rule-filter-empties-real-data': r => { writeFileSync(join(ec(r), `pilot-${B}`, 'drawn.json'), JSON.stringify({ 'thorpe-marsh/pylons': 0 })); },
  'drone-ground-not-black': r => { writeFileSync(join(ec(r), `pilot-${B}`, 'drawn.json'), JSON.stringify({ 'thorpe-marsh/pylons': 153, 'thorpe-marsh/labels': 12, ground: { 'thorpe-marsh-233m': { dark_fraction: 0.97 } } })); },
  'terrain-unknown-never-zero': r => w(r, `${T}/pilot-walk.js`, `function eye(lat, lon) { return (${READ} ?` + `? 0) + 1.7; }\n`),
  'card-says-not-live': r => w(r, `${T}/pilot-grid.js`, `function srcLine(kind) { return '<p>Source: GridAtlas.</p>'; }\n`),
  'model-provenance-tag': r => w(r, `${T}/grid-engine.mjs`, `export const block = { kind: 'pylon', ${PROV}'real' };\n`),
  'dark-view-look-preserved': r => { const p = join(r, T, 'preserve', 'dark-view-look.json'); const j = JSON.parse(readFileSync(p, 'utf8')); j.poses.start.labels.pop(); writeFileSync(p, JSON.stringify(j)); commit(r, 'tidy the reference'); },
  'dark-view-look-preserved#site': r => { const p = join(ec(r), `pilot-${B}`, 'look.json'); const j = JSON.parse(readFileSync(p, 'utf8')); j.poses.start.layers.darkfx = { 'stroke:255,0,170': { calls: 1, segs: 11 } }; writeFileSync(p, JSON.stringify(j)); },
  'pylon-positions-said-estimated': r => w(r, `${T}/pilot-pylons.js`, PYLONS.replace(/, at estimated positions/, '')),
  'drone-labels-stay': r => { writeFileSync(join(ec(r), `pilot-${B}`, 'drawn.json'), JSON.stringify({ 'thorpe-marsh/pylons': 153, 'thorpe-marsh/labels': 0, ground: { 'thorpe-marsh-233m': { dark_fraction: 0.08 } } })); },
};

let failed = 0;
const base = clean();
const res = run(base);
for (const v of VACCINES) {
  const x = res[v];
  if (!x) { console.log(`FAIL ${v}: not in the registry`); failed++; continue; }
  if (x.state !== 'immune') { console.log(`FAIL ${v}: expected immune on the clean fixture, got ${x.state}: ${(x.findings || []).join(' | ').slice(0, 300)}`); failed++; }
}
for (const key of [...VACCINES, ...EXTRA_BREAKS]) {
  const v = key.split('#')[0];
  const copy = mkdtempSync(join(tmpdir(), 'cvaa-dv-broken-'));
  rmSync(copy, { recursive: true, force: true });
  cpSync(base, copy, { recursive: true });
  BREAKS[key](copy);
  const y = run(copy)[v];
  if (y && y.state === 'fail' && y.findings.length) console.log(`ok   ${key}: red on the broken copy: ${y.findings[0].slice(0, 150)}`);
  else { console.log(`FAIL ${key}: expected red on the broken copy, got ${y && y.state}`); failed++; }
  rmSync(copy, { recursive: true, force: true });
}
rmSync(base, { recursive: true, force: true });
console.log(failed ? `drone-view vaccines: ${failed} FAILED` : `drone-view vaccines: all ${VACCINES.length} immune on the clean fixture and red on their broken copy`);
process.exit(failed ? 1 : 0);
