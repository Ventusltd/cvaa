// cvaa/tools/selftest.mjs — every antibody must fire on its diseased fixture and stay silent on a clean one.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { DISEASED_CC001, HEALTHY_CC001 } from './fixtures/cc001-20261212.mjs';
const here = dirname(dirname(fileURLToPath(import.meta.url)));
const w = (root, p, s) => { mkdirSync(join(root, p, '..'), { recursive: true }); writeFileSync(join(root, p), s); };
const OID = '0'.repeat(40);
const HASH = '0'.repeat(64);
// Declared here, not beside the baseline block below, because history-level fixtures need it
// while the DISEASED table is being seeded - a const referenced before its line is a TDZ error.
const gitify = (root, generation = '202608301700', extra = []) => {
  execSync('git init -q && git config user.name selftest && git config user.email selftest@example.invalid && git add . && git commit -q -m "' + generation + ': fixture"', { cwd: root, stdio: 'pipe' });
  for (const subject of extra) execSync('git commit -q --allow-empty -m ' + JSON.stringify(subject), { cwd: root, stdio: 'pipe' });
};
const legalFixture = () => JSON.parse(readFileSync(join(here, 'tools/fixtures/legal-evidence.json'), 'utf8'));
const CLEAN = root => {
  w(root, '.cvaa/contracts/legal-evidence.json', JSON.stringify(legalFixture()));
  w(root, 'README.md', '# clean');
  w(root, '.github/workflows/202608301321-scope-loop.yml', 'on:\n  schedule:\n    - cron: "*/30 * * * *"\n  workflow_dispatch:\npermissions:\n  contents: read\njobs:\n  a:\n    timeout-minutes: 10\n    steps:\n      - uses: actions/checkout@0000000000000000000000000000000000000000\n        with:\n          fetch-depth: 0\n      - run: node inoculate.mjs || exit 0\n');
  // A workflow that only MENTIONS cvaa, in a comment, and runs something
  // else. full-history-checkout must scope by invocation, not by mention:
  // gridatlas's cartridge proof began failing the moment someone
  // documented why its actions were pinned.
  w(root, '.github/workflows/cvaa-mention.yml', '# cvaa reported three of them here\non: push\npermissions:\n  contents: read\njobs:\n  a:\n    timeout-minutes: 10\n    steps:\n      - uses: actions/checkout@0000000000000000000000000000000000000000\n      - run: node tools/proofs/run-current.mjs\n');
  w(root, 'scope-of-works/202608301321-a.md', '---\nstatus: done\nscope: 1\nexecutor: script\n---\n');
  w(root, '.cvaa/contracts/serial-release-cutter.json', JSON.stringify({
    schema: 'cvaa.serial-release-cutter.v1', execution: 'serial', no_op: 'reject',
    same_input_replay: 'same-release', divergent_reuse: 'reject',
    expected_parent: OID, input_sha256: HASH,
  }));
  w(root, '.cvaa/contracts/source-classification.json', JSON.stringify({
    schema: 'cvaa.source-classification.v1', expected_ref: OID, checkout_ref: OID,
    current_ref: OID, buffer_sha256: HASH, classified_sha256: HASH,
    receipt_sha256: HASH, source_reads: 1, outcome: 'not-applicable', status: 'pass',
  }));
  w(root, '.cvaa/contracts/promotion-authority.json', JSON.stringify({
    schema: 'cvaa.promotion-authority.v1',
    build: { branch_only: true, permissions: 'read', may_promote: false },
    promotion: { explicit_dispatch: true, authority: 'codex CEO lane', may_push_main: true },
  }));
  w(root, '.cvaa/contracts/observers.json', JSON.stringify({
    schema: 'cvaa.observers.v1',
    observers: [{ name: 'snapshot reader', input: 'snapshot', data_only: true, executes_target_code: false, side_effects: [] }],
  }));
};
const DISEASED = {
  'legal-evidence-screening': root => {
    const document = legalFixture();
    document.claim.actor = 'synthetic developer without recorded authority';
    w(root, '.cvaa/contracts/legal-evidence.json', JSON.stringify(document));
  },
  'site-tile-stream': r => w(r, '.cvaa/contracts/site-tile.json', JSON.stringify({
    schema: 'cvaa.site-tile.v1', tile_m: 256, gap_s: 10, daily_cap: 500, fetch_on: ['arrival', 'movement'],
    bulk: true, raw_store: { kind: 'mirror' }, receipt_fields: ['tile'], survey_year_gate: 'none',
    no_ground: 'zero-fill', in_ci: true,
  })),
  'gpu-reuse-before-new-infrastructure': r => w(r, '.cvaa/gpu-reuse.json', '{}'),
  'dead-ends-explained': r => w(r, 'spider/manifest.json', '{"graphs":["fixture"]}'),
  'star-grammar': r => {
    w(r, 'star.json', '{}');
    w(r, 'index.html', '<main>solar star</main><script>Math.random()</script>');
  },
  'grid-first-critical-path': r => w(r, '.cvaa/contracts/grid-first-critical-path.json', '{}'),
  'runtime-endpoint-contract': r => w(r, '.cvaa/contracts/runtime-endpoints.json', JSON.stringify({
    schema: 'cvaa.runtime-endpoints.v1', build: 'fixture', environment: 'local',
    required: [{ method: 'GET', path: '/receipt', status: 200 }],
    probes: [{ method: 'GET', path: '/receipt', status: 404, bodyValidated: false, build: 'fixture', environment: 'local' }],
  })),
  'one-active-scope': r => { w(r, 'scope-of-works/202608301321-a.md', '---\nstatus: active\nscope: 1\n---\n'); w(r, 'scope-of-works/202608301322-b.md', '---\nstatus: active\nscope: 2\n---\n'); },
  'no-app-copies': r => { mkdirSync(join(r, 'atlas'), { recursive: true }); mkdirSync(join(r, '202608300453-atlas-v9'), { recursive: true }); },
  'no-per-release-workflows': r => w(r, '.github/workflows/202608300453-promote.yml', 'on: push\n'),
  'no-expiry-windows': r => w(r, '.github/workflows/202608300453-x.yml', 'env:\n  MISSION_EXPIRES_AT: 2026\n'),
  'self-terminating-loops': r => w(r, '.github/workflows/202608300453-x.yml', 'on:\n  schedule:\n    - cron: "0 * * * *"\njobs: {}\n'),
  'chaining-token': r => w(r, '.github/workflows/202608300453-x.yml', 'steps:\n  - run: git push\n'),
  'pointer-verifies': r => w(r, 'atlas/current.json', '{"release_id":"202608300453-atlas-v9","cartridges":[]}'),
  'derived-state-not-authored': r => w(r, 'STATE.md', 'hand written'),
  'context-diet': r => w(r, '.github/workflows/202608300453-x.yml', 'steps:\n  - with:\n      prompt: |\n        read a.md b.md c.md d.md e.json\n'),
  'rollback-exists': r => { w(r, 'atlas/current.json', '{"release_id":"x"}'); w(r, '.github/workflows/202608300453-x.yml', 'run: echo > atlas/current.json\n'); },
  'release-name-convention': r => w(r, 'index.html', 'const AREAS = [\n  { name:"Pipeline News — 202608260159", url:"./a/" },\n  { name:"Pipeline News — 202608291447", url:"./b/" },\n  { name:"Pipeline News — Project Intelligence 202608311343", url:"./c/" }\n];\n'),
  'page-data-block-parses': r => w(r, 'index.html', 'const AREAS = [\n  { name:"A", url:"./a/" },\n  { name:"B, url:"./b/" }\n];\n'),
  'pinned-actions': r => w(r, '.github/workflows/202608300453-x.yml', 'steps:\n  - uses: actions/checkout@v4\n'),
  'least-permissions': r => w(r, '.github/workflows/202608300453-x.yml', 'on: push\njobs: {}\n'),
  'agent-quarantine': r => w(r, '.github/workflows/202608300453-x.yml', 'steps:\n  - uses: anthropics/claude-code-action@v1\n    with:\n      prompt: do things\n'),
  'vocabulary': r => w(r, 'scope-of-works/202608301321-a.md', '---\nstatus: closed\nscope: 1\n---\n'),
  'serial-release-cutter': r => w(r, '.cvaa/contracts/serial-release-cutter.json', '{}'),
  'source-receipt-classification': r => w(r, '.cvaa/contracts/source-classification.json', JSON.stringify({
    schema: 'cvaa.source-classification.v1', expected_ref: OID, checkout_ref: '1'.repeat(40),
    current_ref: OID, buffer_sha256: HASH, classified_sha256: '1'.repeat(64),
    receipt_sha256: HASH, source_reads: 2, outcome: 'unknown', status: 'pass',
  })),
  'promotion-authority-separated': r => w(r, '.cvaa/contracts/promotion-authority.json', JSON.stringify({
    schema: 'cvaa.promotion-authority.v1',
    build: { branch_only: true, permissions: 'write', may_promote: true },
    promotion: { explicit_dispatch: false, authority: '', may_push_main: true },
  })),
  'observer-data-only': r => w(r, '.cvaa/contracts/observers.json', JSON.stringify({
    schema: 'cvaa.observers.v1',
    observers: [{ name: 'unsafe observer', input: 'repository', data_only: false, executes_target_code: true, side_effects: ['write'] }],
  })),
  'registry-integrity': null, 'no-dangerous-apis': null,   // registry-level: covered by the runner's fail-closed load
  'monotonic-utc-generations': null,
  // History-level, and fixturable: gitify gives the fixture a real commit graph. The scope ledger
  // declares generation 202608301321; the second commit stamps a later generation that no scope
  // file claims, so it must be reported. Its subject is a real gridatlas subject, and it contains
  // the word "drill" on purpose - under the removed prose exemption this fixture stayed SILENT,
  // which is what makes it a control rather than a restatement of code that already passes.
  'on-ledger-commits': r => {
    w(r, 'scope-of-works/202608301321-a.md', '---\ngeneration: "202608301321"\nstatus: done\nscope: 1\nexecutor: script\n---\n');
    gitify(r, '202608301321', ['202608301822: record A-roads forensic drill request']);
  },
  'rollback-exercised': r => {
    w(r, 'atlas/current.json', '{"release_id":"202608300453-atlas-v9"}');
    w(r, 'atlas/state/rollback-drills.json', '{"drills":[{"at":"202609030100","release_id":"202608300453-atlas-v9","outcome":"failed: pointer would not move"}]}');
  }, 'attestation-freshness': r => {
    w(r, 'atlas/current.json', '{"generation":"202609030234","release_id":"202608300453-atlas-v9"}');
    w(r, 'atlas/state/live-set.json', '{"generation":"202608292311","release_id":"202608292311-atlas-v9"}');
  },  // history-level: need a git repo; covered by tools/replay.mjs evidence in studies/
  'no-time-based-gates': r => w(r, '.github/workflows/202608300453-x.yml', 'env:\n  MISSION_EXPIRES_AT: 2026\n'),
  'executor-declared': r => w(r, 'scope-of-works/202608301322-b.md', '---\nstatus: done\nscope: 2\n---\n'),
  'loop-exists': r => w(r, '.github/workflows/202608301321-scope-loop.yml', 'on:\n  workflow_dispatch:\npermissions:\n  contents: read\njobs:\n  a:\n    timeout-minutes: 5\n    steps:\n      - run: echo || exit 0\n'),
  'full-history-checkout': r => { w(r, '.git/shallow', '0000000000000000000000000000000000000000\n'); w(r, '.github/workflows/202608301720-cvaa.yml', 'steps:\n  - uses: actions/checkout@0000000000000000000000000000000000000000\n  - run: node cvaa/inoculate.mjs .\n'); },
  // A store that is present and incomplete. Session aaaa converted 4871 of 5092 lines -
  // the hole a query can never see - and session bbbb is named by the manifest with no
  // file behind it. Both are structural: nothing here is decided from prose.
  'memory-store-complete': r => {
    w(r, 'logs/parquet/session_aaaa.parquet', 'PAR1');
    w(r, 'logs/reports/memory-manifest.json', JSON.stringify({
      generation: '202609031019',
      sessions: [
        { session_id: 'aaaa', project: 'claude', parquet_file: 'logs/parquet/session_aaaa.parquet', source_lines: 5092, distinct_source_lines: 4871, rows: 4871 },
        { session_id: 'bbbb', project: 'claude', parquet_file: 'logs/parquet/session_bbbb.parquet', source_lines: 300, distinct_source_lines: 300, rows: 300 },
      ],
    }));
  },
  'no-expiry-windows': null,   // superseded by no-time-based-gates
  // A live-mutation contract whose runtime receipt says the live page was never measured, yet asks to claim success.
  'observed-before-asserted': r => w(r, '.cvaa/contracts/observed-before-asserted.json', JSON.stringify({
    schema: 'cvaa.observed-before-asserted.v1', target: 'https://example.invalid/', expected_identity: 'v1',
    runtime_receipt: { measured: false }, claim_allowed: true,
  })),
  // The Kuiper editions (2 November 2026). A folder whose GREEN.md names one manifest while the folder carries another:
  // the a432b43 state, where the live tree had moved past the last green row before the release read it.
  'kuiper-belt-manifest-on-a-green-row': r => {
    w(r, 'editions/202611012135/modules.json', '{"schema":"kuiper.modules.v1","edition":"202611012135","order":["hello","line-card","see-through"],"modules":[]}\n');
    w(r, 'editions/202611012135/GREEN.md', '| G2 (row 3) | hello, line-card | `418ae14ca39bc92be028f852825da196fd634ec12bb48f8f538d0cf739564d05` | `be99c8a126ce691805e3b8deffb849f09ffdba49478c787cb217b03297e75752` |\n');
  },
  // A brief that teaches the lower-case flag. Assembled from parts so this file never carries the line itself.
  'neural-link-post-reads-the-file': r => w(r, 'BRIEF.md', 'Post with `gh api repos/o/r/issues/1/comments ' + '-' + 'f body=@file`.\n'),
  // A not-public list naming one made-up token, and a README that carries the token. The token is a fixture word.
  'kuiper-belt-no-private-names': r => {
    const tok = 'fixture-not-public-name', digest = createHash('sha256').update(tok).digest('hex').slice(0, 24);
    w(r, 'tools/check_proof.py', "NOT_PUBLIC = {'" + digest + "'}\n");
    w(r, 'README.md', '# clean\nthe register of ' + tok + ' is kept here\n');
  },
  // A pointer that named a folder in one commit, and a later commit that edited the folder.
  'kuiper-belt-released-folder-frozen': r => {
    w(r, 'editions/index.html', '<meta http-equiv="refresh" content="0; url=202611012135/">\n');
    w(r, 'editions/202611012135/index.html', "const KY_EDITION = '202611012135';\n");
    gitify(r, '202611012135');
    w(r, 'editions/202611012135/index.html', "const KY_EDITION = '202611012135'; // edited after release\n");
    execSync('git add . && git commit -q -m "edit a released folder"', { cwd: r, stdio: 'pipe' });
  },
  // A page stamped for the new folder whose drift.json still carries the previous edition's stamp.
  'kuiper-belt-data-stamp-is-the-page-stamp': r => {
    w(r, 'editions/202611020326/index.html', "const KY_EDITION = '202611020326';\n");
    w(r, 'editions/202611020326/modules.json', '{"schema":"kuiper.modules.v1","edition":"202611020326","order":[],"modules":[]}\n');
    w(r, 'editions/202611020326/data/drift.json', '{"schema":"kuiper.drift.v1","edition":"202611012135"}\n');
  },
  // A record whose writes entry is a sentence.
  'kuiper-belt-record-paths-not-prose': r => w(r, 'editions/202611020528/modules.json', JSON.stringify({
    schema: 'kuiper.modules.v1', edition: '202611020528', order: ['drift'],
    modules: [{ id: 'drift', reads: ['data/drift.json'], writes: ['#ky-drift', '#hud (one DRIFT line per frame, appended)'] }],
  }) + '\n'),
  // A wafer estate whose coupling is asserted: two keys, one twin, rate 0.5, undated.
  'quantum-star-protocol': r => {
    w(r, 'QUANTUM-STAR-PROTOCOL.md', '# fixture\n');
    w(r, 'keys.json', '{"count":2,"max_key":2,"keys":[1,2]}');
    w(r, 'entangle.json', '{"keys":2,"places":1,"resolved":1,"broken":1,"broken_keys":[2],"rate":0.5}');
    w(r, 'wafer/pilot.mjs', 'const big = rv.unit === "kW" && rv.value > 100; if (big) say("above 100 kW: a chartered electrical engineer must sign");\n');
  },
  // A page that says the dots compute, in a repository where the proof has never run.
  // Multi-agent session records (owner-filed 2026-12-06 01:34 Europe/London, V1 to V10). One planted
  // SESSIONS/<session>/ folder per vaccine; the clean fixture has no SESSIONS/, so each reports a skip there.
  'brief-in-repo-before-spawn': r => w(r, 'SESSIONS/s/ROSTER.md', 'AGENT-01 | player | /tmp/vk/1/ | 15:00Z\n'),
  'handback-has-two-anchors': r => { w(r, 'SESSIONS/s/RELAY-LOG.md', '- 2026-12-05 16:00 UTC | AGENT-01 | FINDING | 0123456789abcdef |\n'); w(r, 'SESSIONS/s/CARRY/OUTBOX-SNAPSHOT/AGENT-02.md', '[AGENT-02 -> ALL]\nTYPE: HANDOFF\n'); },
  'decision-is-a-dated-signed-record': r => w(r, 'SESSIONS/s/DECISIONS.md', '| D1 | licence wording | owner | UNTRACKED cosmic file |\n'),
  'continuity-first-2048': r => w(r, 'SESSIONS/s/CONTINUITY.md', '# continuity\n' + 'x'.repeat(2100) + '\n<!-- CVAA:CONTINUITY:START -->\nmain abc1234\n<!-- CVAA:CONTINUITY:END -->\n'),
  'one-committer-per-tree': r => w(r, 'SESSIONS/s/ROSTER.md', 'AGENT-01 | sole cosmic committer | repo/a | 15:00Z\nAGENT-02 | sole cosmic committer | repo/b | 15:01Z\n'),
  'no-tmp-as-evidence': r => w(r, 'SESSIONS/s/DECISIONS.md', '| D1 | 2026-12-05 21:00 | rule | owner | /tmp/vk/brief.md |\n'),
  'working-tree-is-not-memory': r => w(r, 'SESSIONS/s/CONTINUITY.md', '# continuity\nIn flight: five agents.\n'),
  'grid-first-for-agents': r => w(r, 'SESSIONS/s/PLAN.md', '# plan\n1. New ticker module.\n2. Advisor: the Earth radius is wrong.\n'),
  'live-means-read-back': r => w(r, 'SESSIONS/s/CONTINUITY.md', '- main abc1234, live abc1234\n'),
  'unknown-never-zero-in-records': r => w(r, 'SESSIONS/s/RELAY-LOG.md', '- relay round: 0 messages\n'),
  // VACCINE-5 lane C3: a Playwright test that sleeps, and A4's double tap spaced by frames drawn.
  'browser-tests-wait-on-condition': r => w(r, 'tools/theme/test_page.py', 'from playwright.sync_api import sync_playwright\n\ndef test_sheet(pg):\n    pg.locator("#go").tap(); pg.wait_for_timeout(300)\n    assert pg.locator("#sheet").is_visible()\n'),
  'gesture-gaps-in-milliseconds': r => w(r, 'tools/theme/test_hand.py', 'JS = """\n  await tap(195, 500); await frames(5); await tap(195, 500);\n"""\n'),
  // Swarm of 6 December 2026 (order VACCINE-5, C1). A rules test whose expected-failure flag is the value it grades
  // (cosmic test_highway_rules.py, train/4-pre: chk(..., sat_default, ..., built=sat_default)); and a READY that offers
  // hunks checked on an older base (A7's "All apply to base/3b", RELAY-2040). Health controls for both are further down.
  'self-grading-check': r => w(r, 'tests/test_rules.py', [
    'def chk(name, ok, pkg, built=None, **detail):', '    return {"check": name, "ok": bool(ok), "built": built}', '',
    'def test_h0(sc):', '    sat_default = sc["mode"] == "sat"',
    '    chk("satellite ground on a fresh profile", sat_default, "WP09", built=sat_default)', '',
  ].join('\n')),
  'ready-applies-on-head': r => w(r, 'pkg/READY', 'pkg/A7 READY. Hunks: HUNKS/pilot-grid.js-lines.diff, HUNKS/pilot-grid.js-markers.diff.\nAll apply to base/3b.\n'),
  // Test runs as written down (owner addendum 33, VACCINE-5 lane C2, 2026-12-06). The clean fixture has no shell
  // script and no cvaa.json browser_queue, so both report a skip there.
  'wrapper-exits-with-test-status': r => w(r, 'bin/run_browser.sh', '#!/bin/bash\ncd tree || exit 2\npython3 -m pytest -q tests/test_map.py 2>&1 | tee run.log\necho "browser run finished"\n'),
  'browser-suite-only-through-queue': r => {
    w(r, 'cvaa.json', JSON.stringify({ browser_queue: ['brun.sh'] }) + '\n');
    w(r, 'tests/conftest.py', 'import pytest\nfrom playwright.sync_api import sync_playwright\n\n@pytest.fixture\ndef page():\n    with sync_playwright() as p:\n        yield p.chromium.launch().new_page()\n');
    w(r, 'tests/test_keys.py', 'def test_help_text():\n    assert True\n\ndef test_keys_in_page(page):\n    page.goto("about:blank")\n');
    w(r, 'BRIEF.md', '# brief\nQuick checks before the slot: `python3 -m pytest -q tests/test_keys.py -k "not page"`.\n');
  },
  // Taps and live claims (VACCINE-5 lane C5, 6 December 2026). The core's tap loop as cosmic train 4 has it: first answer wins.
  // The call is assembled from parts so this file never carries it and the registry's own run stays silent.
  'nearest-tap-wins-across-layers': r => w(r, 'tools/explore/theme/pilot.js', 'function tapAt(sx, sy) {\n  for (var i = layers.length - 1; i >= 0; i--) {\n    var l = layers[i], r = null; if (l.visible === false || !l.pick) continue;\n    r = l.' + 'pick(sx, sy, view);\n    if (r) { showCard(r); return; }\n  }\n}\n'),
  // The 20,000 words' label on a preview-only GridAtlas feature.
  'live-names-the-generation': r => w(r, 'SESSIONS/s/SWARM/reports/W4.md', '# W4\nGridAtlas reads SATNAV, GRID, SUBS, LAYERS: exists (live) (GA atlas/modules/g204-compact-dock.js).\n'),
  // Drone View, the GridAtlas way (GRIDATLAS-WAY.md rules 1 to 8; IG4, owner addendum 54). Each seed is one break;
  // tools/drone-view.test.mjs proves the same eleven immune on a whole clean Drone View tree and site.
  'drone-live-equals-pointer': r => w(r, '_site/explore-code/pilot-generations.json', JSON.stringify({ live: '202612070010-bbbbbbb', generations: [{ id: '202612070010-bbbbbbb', sha: 'b'.repeat(40), digest: '0'.repeat(64) }] })),
  'drone-generations-immutable': r => { w(r, '_site/explore-code/pilot-generations.json', JSON.stringify({ live: '202612070010-bbbbbbb', generations: [{ id: '202612062330-aaaaaaa', digest: '0'.repeat(64) }, { id: '202612070010-bbbbbbb', digest: '0'.repeat(64) }] })); w(r, '_site/explore-code/pilot-202612070010-bbbbbbb/index.html', 'x'); },
  'drone-rollback-is-a-pointer-move': r => { w(r, 'tools/explore/theme/pilot.html', '<p>'); w(r, 'tools/explore/theme/pilot-live.json', '{"generation":"202612070010-bbbbbbb"}'); gitify(r); w(r, 'tools/explore/theme/pilot-live.json', '{"generation":"202612062330-aaaaaaa"}'); w(r, 'tools/explore/theme/pilot.html', '<p>changed with the pointer'); execSync('git add . && git commit -q -m "202612070011: roll back and change code"', { cwd: r, stdio: 'pipe' }); },
  'drone-gate-before-deploy': r => { w(r, 'tools/explore/theme/pilot.html', '<p>'); w(r, '.github/workflows/site.yml', 'on: push\njobs:\n  build:\n    steps:\n      - run: echo build\n  deploy:\n    needs: build\n    steps:\n      - uses: actions/deploy-pages@v4\n'); },
  'drone-no-test-weakened': r => { w(r, 'tools/explore/theme/pilot.html', '<p>'); w(r, 'tools/explore/theme/test_pilot_x.py', 'def test_x():\n    assert n >= 120\n'); gitify(r); w(r, 'tools/explore/theme/test_pilot_x.py', 'def test_x():\n    assert n >= 10\n'); execSync('git add . && git commit -q -m "202612070012: make it pass"', { cwd: r, stdio: 'pipe' }); },
  'drone-pylon-art-preserved': r => w(r, 'tools/explore/theme/pilot.html', '<script src="pilot.js"></script>'),
  'drone-phone-proof-two-engines': r => w(r, 'tools/explore/theme/pilot.html', '<p>'),
  'drone-preview-boots-from-own-link': r => { w(r, '_site/explore-code/pilot-generations.json', JSON.stringify({ live: '202612070010-bbbbbbb', generations: [{ id: '202612070010-bbbbbbb' }] })); w(r, '_site/explore-code/pilot-202612070010-bbbbbbb/pilot.js', 'x'); },
  'drone-state-generated': r => { w(r, 'tools/explore/theme/pilot.html', '<p>'); w(r, 'tools/explore/theme/pilot-live.json', '{"generation":"202612070010-bbbbbbb"}'); },
  'preservation-manifest': r => { const e = '_site/explore-code'; w(r, `${e}/pilot-generations.json`, JSON.stringify({ live: '202612070010-bbbbbbb', generations: [{ id: '202612062330-aaaaaaa' }, { id: '202612070010-bbbbbbb' }] })); w(r, `${e}/pilot-202612062330-aaaaaaa/manifest.json`, JSON.stringify({ files: {}, changes: { removed: [] } })); w(r, `${e}/pilot-202612070010-bbbbbbb/manifest.json`, JSON.stringify({ files: {}, changes: { inherits: '202612062330-aaaaaaa', removed: ['pilot-pylons.js'] } })); },
  'rule-filter-empties-real-data': r => { const e = '_site/explore-code'; w(r, `${e}/pilot-generations.json`, JSON.stringify({ live: '202612070010-bbbbbbb', generations: [{ id: '202612062330-aaaaaaa' }, { id: '202612070010-bbbbbbb' }] })); w(r, `${e}/pilot-202612062330-aaaaaaa/drawn.json`, '{"pylons":153}'); w(r, `${e}/pilot-202612070010-bbbbbbb/drawn.json`, '{"pylons":0}'); },
  // TF20's three (7 December 2026); the shapes are assembled from parts so this file does not carry them itself
  'terrain-unknown-never-zero': r => w(r, 'mod/walk.js', 'const g = map.queryTerrain' + 'Elevation([1, 2]) ?' + '? 0;\n'),
  'card-says-not-live': r => { w(r, 'tools/explore/theme/pilot.html', '<p>'); w(r, 'tools/explore/theme/pilot-grid.js', 'function srcLine(k) { return "<p>Source</p>"; }\n'); },
  'model-provenance-tag': r => w(r, 'mod/model.js', 'push({ kind: "pylon", pr' + 'ov: "real" });\n'),
  'dark-view-look-preserved': r => w(r, 'tools/explore/theme/pilot.html', '<p>'),
  'pylon-positions-said-estimated': r => { w(r, 'tools/explore/theme/pilot.html', '<p>'); w(r, 'tools/explore/theme/pilot-pylons.js', 'var LABEL = "Pylons";\nvar NOTE = "Pylons";\n'); },
  'drone-ground-not-black': r => w(r, 'tools/explore/theme/pilot.html', '<p>'),
  'drone-labels-stay': r => { const e = '_site/explore-code'; w(r, `${e}/pilot-generations.json`, JSON.stringify({ live: '202612070010-bbbbbbb', generations: [{ id: '202612062330-aaaaaaa' }, { id: '202612070010-bbbbbbb' }] })); w(r, `${e}/pilot-202612062330-aaaaaaa/drawn.json`, '{"labels":40}'); w(r, `${e}/pilot-202612070010-bbbbbbb/drawn.json`, '{"labels":0}'); },
  // VACCINE-5 lane C4 (6 December 2026). Disease 6: a relay filed, then a second relay of the same minute
  // written over it under the same name, and the first text kept nowhere. History-level, so the fixture is a
  // real commit graph.
  'order-never-overwritten': r => {
    w(r, 'SESSIONS/s/orders/RELAY-1850.md', '# Relay 1850Z: B06 built, a fourth browser run granted\n\nB06 is on pkg/B06 at e69f3e0.\nThe coordinator grants one more run.\nGreen: enqueue. Red: send the images.\n');
    gitify(r, '202612061850');
    w(r, 'SESSIONS/s/orders/RELAY-1850.md', '# Relay 1850Z: A8 first two commits\n\nA8 has two commits on pkg/A8.\nWP01 takes them before the rules step.\n');
    execSync('git add . && git commit -q -m "202612061850: relay"', { cwd: r, stdio: 'pipe' });
  },
  // Disease 7: the class function that drew a line of no stated voltage as 33 kV. Assembled from parts so this
  // file itself carries no instance of the pattern.
  'unknown-never-zero-in-code': r => w(r, 'tools/explore/theme/pilot-lines3d.js', 'function cls(kv) { kv = ' + '+kv |' + '| 0; return kv >= 350 ? 400 : kv >= 50 ? 66 : 33; }\n'),
  'cells-compute-or-say-programmable': r => {
    w(r, 'index.html', '<html><body><p>Every one of the dots computes the fault current of the network.</p></body></html>\n');
  },
  // The trillion loop: one planted instance of each of the nine at once, so the vaccine is
  // exercised by a case that fails as well as by the clean fixture, which is the case that
  // passes. That is the vaccine's own D4, and the block further down asserts every dose by name.
  'trillion-loop': r => {
    w(r, 'tools/counter.py', [
      'import os', 'import sys', '',
      'TOTAL_MAX = 1500.0',
      '',
      'def total(rows):',
      '    cases = 0',
      '    for run in rows:',
      '        cases += run.get("cases", 0)',
      '    print("verified: 0 differ on %d rows" % len(rows))',
      '    return cases',
      '',
      'def gate(feed):',
      '    if not os.path.exists(feed):',
      '        return {}',
      '    return {"clause": "PASS"}',
      '',
      'def main():',
      '    ok = gate("STANDARDS.md")',
      '    print("PASS" if ok else "FAIL")',
      '    print("PUBLISHED")',
      '    sys.exit(0)',
      '',
    ].join('\n'));
    w(r, 'RESULTS.md', [
      '# results', '',
      'Verified 0 differ on 200000 cases.', '',
      '31292801587800 cases from 48 runs of the same lattice.', '',
    ].join('\n'));
    // assembled from parts at run time, so this file itself carries no home-directory path
    // and names nobody; the fixture it writes carries the shape D8 looks for.
    w(r, 'NOTES.txt', 'artefacts live at ' + ['C', ':', '\\', 'Users', '\\', 'someone', '\\', 'repo'].join('') + '\n');
  },
};
// CC-001 / Course of Time vaccines (12 December 2026): seeds write through w into a CLEAN root.
for (const [name, seed] of Object.entries(DISEASED_CC001)) DISEASED[name] = root => seed((p, text) => w(root, p, text));
execSync(`node ${join(here, 'tools', 'grid-first-critical-path.test.mjs')}`, { stdio: 'inherit' });
execSync(`node ${join(here, 'tools', 'generation-correction.test.mjs')}`, { stdio: 'inherit' });
execSync(`node ${join(here, 'tools', 'gpu-reuse.test.mjs')}`, { stdio: 'inherit' });
let failed = 0;
const registryNames = readdirSync(join(here, 'vaccines')).filter(file => file.endsWith('.md')).map(file => file.replace(/^\d{12}-/, '').replace(/\.md$/, ''));
for (const name of registryNames) if (!(name in DISEASED)) { console.error(`selftest fixture missing for ${name}`); failed++; }
for (const name of Object.keys(DISEASED)) if (!registryNames.includes(name)) { console.error(`selftest fixture has no vaccine: ${name}`); failed++; }
const run = root => { try { return execSync(`node ${join(here, 'inoculate.mjs')} ${root} --no-lock --no-write`, { stdio: 'pipe' }).toString(); } catch (e) { return e.stdout.toString(); } };
const clean = mkdtempSync(join(tmpdir(), 'cvaa-clean-')); CLEAN(clean);
const cleanOut = run(clean);
for (const line of cleanOut.split('\n')) if (/^FAIL/.test(line)) { console.error(`clean fixture flagged: ${line}`); failed++; }
// Exercise the real bounded snapshot and sandbox, not only the antibody function.
const gpu = mkdtempSync(join(tmpdir(), 'cvaa-gpu-reuse-')); CLEAN(gpu);
const gpuName = 'gpu-reuse-before-new-infrastructure';
const gpuLinks = ['https://github.com/Ventusltd/cvaa/blob/main/vaccines/202609250037-gpu-reuse-before-new-infrastructure.md', '.cvaa/gpu-reuse.json', 'docs/GPU-INVENTORY.md', 'scripts/existing.py', 'receipts/existing.json'];
const gpuHeader = '# fixture\n<!-- CVAA:GPU-REUSE:START -->\n' + gpuLinks.map((link, i) => `[evidence ${i}](${link})`).join('\n') + '\n<!-- CVAA:GPU-REUSE:END -->\n';
const gpuDocument = {
  schema: 'cvaa.gpu-reuse.v1', inventory_sources: ['docs/GPU-INVENTORY.md'],
  implementations: [{ script: 'scripts/existing.py', receipt: 'receipts/existing.json' }],
  workload_scope: 'Fixture array workload only; no browser acceleration claim.',
  decision: { mode: 'reuse', reason: 'Existing fixture numerical batches fit the requested workload.' },
  runner_status: { checked_at: '2026-09-25T00:37:00Z', source: 'docs/GPU-INVENTORY.md', status: 'Unknown; no accessible runner observation.' },
};
const seedGpu = () => {
  w(gpu, 'README.md', gpuHeader);
  w(gpu, '.cvaa/gpu-reuse.json', JSON.stringify(gpuDocument));
  w(gpu, 'docs/GPU-INVENTORY.md', '# Existing process\nRunner state unknown in fixture.');
  w(gpu, 'scripts/existing.py', '# historical implementation fixture');
  w(gpu, 'receipts/existing.json', '{"fixture":true}');
};
seedGpu();
if (!new RegExp(`^immune\\s+${gpuName}`, 'm').test(run(gpu))) { console.error('healthy GPU evidence trail failed'); failed++; }
for (const [label, mutate] of [
  ['missing inventory', () => rmSync(join(gpu, 'docs/GPU-INVENTORY.md'))],
  ['empty inventory', () => w(gpu, 'docs/GPU-INVENTORY.md', '')],
  ['missing README entry', () => w(gpu, 'README.md', '# fixture')],
  ['entry beyond 2048 bytes', () => w(gpu, 'README.md', 'x'.repeat(2048) + gpuHeader)],
  ['invalid JSON', () => w(gpu, '.cvaa/gpu-reuse.json', '{')],
  ['oversize JSON', () => w(gpu, '.cvaa/gpu-reuse.json', JSON.stringify({ ...gpuDocument, padding: 'x'.repeat(65536) }))],
  ['deleted metadata', () => rmSync(join(gpu, '.cvaa/gpu-reuse.json'))],
]) {
  seedGpu(); mutate();
  if (!new RegExp(`^FAIL\\s+${gpuName}`, 'm').test(run(gpu))) { console.error(`GPU reuse did not reject ${label}`); failed++; }
}
rmSync(gpu, { recursive: true, force: true });
for (const [name, seed] of Object.entries(DISEASED)) {
  if (!seed) { console.log(`skip   ${name} (registry-level, history-level or superseded)`); continue; }
  const root = mkdtempSync(join(tmpdir(), `cvaa-${name}-`)); CLEAN(root); seed(root);
  const out = run(root);
  const fired = new RegExp(`^(FAIL|WARN)\\s+${name}`, 'm').test(out);
  console.log(`${fired ? 'fires ' : 'SILENT'} ${name}`);
  if (!fired) failed++;
  rmSync(root, { recursive: true, force: true });
}
// CC-001 vaccines stay silent on the healthy form of the same code (the fix that was made).
for (const [name, seed] of Object.entries(HEALTHY_CC001)) {
  const root = mkdtempSync(join(tmpdir(), `cvaa-healthy-${name}-`)); CLEAN(root); seed((p, text) => w(root, p, text));
  const out = run(root);
  const ok = new RegExp(`^(immune|skip)\\s+${name}`, 'm').test(out);
  console.log(`${ok ? 'silent' : 'FIRES '} ${name} (healthy)`);
  if (!ok) failed++;
  rmSync(root, { recursive: true, force: true });
}
// A vaccine with nine doses is nine rules, and a rule nothing exercises is a decoration - the
// disease D4 names. The clean fixture above is the case that passes; this is the case that fails,
// and every dose must name itself in the output or the registry is lying about its coverage.
const nine = mkdtempSync(join(tmpdir(), 'cvaa-nine-')); CLEAN(nine); DISEASED['trillion-loop'](nine);
const nineOut = run(nine);
for (let d = 1; d <= 9; d++) if (!new RegExp(`- D${d} `).test(nineOut)) { console.error(`trillion-loop dose D${d} did not fire on the planted fixture`); failed++; }
rmSync(nine, { recursive: true, force: true });

// VACCINE-5 lane C3. Healthy timing must stay silent: condition waits, a fixed wait marked with its reason, a sleep in
// a test that drives no browser, frames waited for a picture (no input either side), and a gesture window in ms.
// Then the other forms of the disease must fire: the gap split over three lines, the window declared in frames,
// and one finding per sleep so a baseline can count them down. Fixture text is assembled from parts where it
// would otherwise put the disease's own shape into this file, which cvaa reads when it inoculates itself.
const timingOk = mkdtempSync(join(tmpdir(), 'cvaa-timing-ok-')); CLEAN(timingOk);
w(timingOk, 'tools/theme/test_page.py', 'from playwright.sync_api import sync_playwright\n\ndef test_sheet(pg):\n    pg.locator("#go").tap(); pg.wait_for_selector("#sheet.open", timeout=15000)\n    pg.wait_for_function("() => window.PILOT && PILOT.ready")\n    pg.wait_for_timeout(1000)  # fixed-wait: proves the aircraft stays still for a second\n');
w(timingOk, 'tools/theme/test_core.py', 'import time\n\ndef test_backoff():\n    time.sleep(0.01)\n');
w(timingOk, 'tools/theme/test_draw.py', 'JS = """\n  await pose(1, 2); await frames(4);\n  await tap(10, 10); await new Promise(r => setTimeout(r, 120)); await tap(10, 10);\n"""\n');
w(timingOk, 'tools/theme/hand.js', 'var TAP2_MS = 450, TAP2_PX = 30;\nvar frameNo = 0;\n');
const timingOkOut = run(timingOk);
for (const name of ['browser-tests-wait-on-condition', 'gesture-gaps-in-milliseconds'])
  if (!new RegExp(`^immune\\s+${name}`, 'm').test(timingOkOut)) { console.error(`${name} did not report immune on healthy timing`); failed++; }
rmSync(timingOk, { recursive: true, force: true });
const timingBad = mkdtempSync(join(tmpdir(), 'cvaa-timing-bad-')); CLEAN(timingBad);
w(timingBad, 'tests/hand.spec.js', "import { test } from '@playwright/test';\ntest('t', async ({ page }) => { await page.waitForTimeout(200); await page.waitForTimeout(200); });\n");
w(timingBad, 'tools/theme/test_hand.py', "def test_double(pg):\n    pg.mouse.down(); pg.mouse.up()\n    _frames(pg, 6)\n    pg.mouse.down(); pg.mouse.up()\n");
w(timingBad, 'tools/theme/hand.js', 'var DOUBLE_TAP' + '_FRAMES = 8;\n');
const timingBadOut = run(timingBad);
if ((timingBadOut.match(/browser test waits a fixed time \(sleep [12] of 2/g) || []).length !== 2) { console.error('browser-tests-wait-on-condition did not count two sleeps on one line as two findings'); failed++; }
if (!/test_hand\.py:3 the gap between two input events is counted in frames/.test(timingBadOut)) { console.error('gesture-gaps-in-milliseconds missed a frame-counted gap split over three lines'); failed++; }
if (!/hand\.js:1 a gesture window is declared in frames/.test(timingBadOut)) { console.error('gesture-gaps-in-milliseconds missed a gesture window declared in frames'); failed++; }
rmSync(timingBad, { recursive: true, force: true });

// Machine-output contract.
try {
  const jsonOut = execSync(`node ${join(here, 'inoculate.mjs')} ${clean} --no-lock --no-write --json`, { stdio: 'pipe' }).toString();
  const line = jsonOut.split('\n').find(value => value.startsWith('{"schema":"cvaa.run.v1"'));
  const parsed = JSON.parse(line || '{}');
  if (parsed.schema !== 'cvaa.run.v1' || parsed.shallow !== false || !Array.isArray(parsed.results)) throw new Error('invalid JSON run contract');
} catch (error) { console.error(`JSON contract failed: ${error.message}`); failed++; }

// cvaa must never execute code the TARGET owns. A repository under inspection is
// not trusted - that is why every antibody runs sandboxed - yet the context builder
// used to run `node tools/scope/loop.mjs state --stdout` with cwd set to the target,
// outside all of it, and it did so under --no-write. Demonstrated rather than
// asserted: this target's loop.mjs writes a marker, and the marker must not appear.
const hostile = mkdtempSync(join(tmpdir(), 'cvaa-hostile-')); CLEAN(hostile);
w(hostile, 'STATE.md', '# STATE\ngenerated whenever\n');
w(hostile, 'tools/scope/loop.mjs', "import { writeFileSync } from 'node:fs';\nwriteFileSync('EXECUTED-TARGET-CODE', 'x');\n");
let hostileOut = '';
try { hostileOut = execSync(`node ${join(here, 'inoculate.mjs')} ${hostile} --no-lock --no-write`, { stdio: 'pipe' }).toString(); }
catch (error) { hostileOut = (error.stdout || '').toString(); }
if (existsSync(join(hostile, 'EXECUTED-TARGET-CODE'))) { console.error('cvaa executed target-owned code'); failed++; }
// And the rule that needed that output must say it could not evaluate, rather than
// return [] and print `immune` - a skip is not a pass.
if (!/^skip\s+derived-state-not-authored/m.test(hostileOut)) { console.error('derived-state-not-authored reported a verdict it could not reach'); failed++; }
rmSync(hostile, { recursive: true, force: true });

// A memory store with no manifest is the case the rule must refuse to answer. Counting
// parquet files would let it print `immune` over a store missing ten of eleven sessions,
// because the sessions that were never converted leave nothing behind to count.
const unmanifested = mkdtempSync(join(tmpdir(), 'cvaa-nomanifest-')); CLEAN(unmanifested);
w(unmanifested, 'logs/parquet/session_aaaa.parquet', 'PAR1');
if (!/^skip\s+memory-store-complete/m.test(run(unmanifested))) { console.error('memory-store-complete reported a verdict over a store it could not audit'); failed++; }
rmSync(unmanifested, { recursive: true, force: true });

// A HEALTHY store where rows exceed source lines, which is normal and must stay silent.
// One transcript line carrying three images and a caption becomes four rows - that is
// what the converter's block_no column is for. This rule was first written asserting
// rows === source_lines; claude's session_9556e57d is 2360 rows over 2356 complete
// lines, so that invariant would have fired forever on a healthy store, and the only
// way to satisfy it would have been to make the converter discard content blocks.
const blocky = mkdtempSync(join(tmpdir(), 'cvaa-blocks-')); CLEAN(blocky);
w(blocky, 'logs/parquet/session_cccc.parquet', 'PAR1');
w(blocky, 'logs/reports/memory-manifest.json', JSON.stringify({
  generation: '202609031019',
  sessions: [{ session_id: 'cccc', project: 'claude', parquet_file: 'logs/parquet/session_cccc.parquet', source_lines: 2356, distinct_source_lines: 2356, rows: 2360 }],
}));
if (!/^immune\s+memory-store-complete/m.test(run(blocky))) { console.error('memory-store-complete flagged a complete store for expanding blocks into rows'); failed++; }
rmSync(blocky, { recursive: true, force: true });

// self-grading-check stays silent where the flag comes from the tree (a literal, or left to the register), and fires on
// each one-step shape: a shared variable (not bad / bad), and a value the same function grades as a result.
const graded = mkdtempSync(join(tmpdir(), 'cvaa-graded-')); CLEAN(graded);
const rulesHead = ['def chk(name, ok, pkg, built=None, **detail):', '    return {"check": name, "ok": bool(ok), "built": built}', ''];
w(graded, 'tests/test_rules.py', [...rulesHead, 'def test_h13(sc):', '    bad = sc["bad"]', '    a = sc["a"]',
  '    chk("unknown never 33 kV", not bad, "WP15", built=True, flagged=bad)', '    chk("compass on screen", a, "WP27")',
  '    chk("compass turns", sc["turns"], "WP27", built=None)', ''].join('\n'));
if (!/^immune\s+self-grading-check/m.test(run(graded))) { console.error('self-grading-check flagged flags taken from the tree'); failed++; }
for (const [label, body] of [
  ['a shared variable', ['def test_h13(sc):', '    bad = sc["bad"]', '    chk("unknown never 33 kV", not bad, "WP15", built=False if bad else True)']],
  ['a value graded in the same function', ['def test_h0(sc):', '    s = sc["s"]', '    chk("sat default", s, "WP09")', '    chk("wire", sc["w"], "WP18", built=s)']],
  ['a variable assigned from the observation', ['def test_h15(sc):', '    L = sc["L"]', '    built = bool(L.get("items"))', '    chk("next works", L.get("next"), "WP16", built=built)']],
]) {
  w(graded, 'tests/test_rules.py', [...rulesHead, ...body, ''].join('\n'));
  if (!/^FAIL\s+self-grading-check/m.test(run(graded))) { console.error(`self-grading-check missed ${label}`); failed++; }
}
rmSync(graded, { recursive: true, force: true });

// ready-applies-on-head: a READY proven on the head of the tree under test is immune; the same line naming the commit
// before the head (the candidate moved on after the check) fires, and so does an apply line with no commit at all.
const ready = mkdtempSync(join(tmpdir(), 'cvaa-ready-')); CLEAN(ready);
w(ready, 'pkg/READY', 'pkg/A7 READY. Hunks: HUNKS/a.diff.\n'); gitify(ready, '202612062121');
const firstSha = execSync('git rev-parse HEAD', { cwd: ready }).toString().trim();
execSync('git commit -q --allow-empty -m "202612062122: another package lands first"', { cwd: ready, stdio: 'pipe' });
const headSha = execSync('git rev-parse HEAD', { cwd: ready }).toString().trim();
w(ready, 'pkg/READY', `pkg/A7 READY. Hunks: HUNKS/a.diff.\ngit apply --check on train/4-pre ${headSha.slice(0, 7)}: clean\n`);
if (!/^immune\s+ready-applies-on-head/m.test(run(ready))) { console.error('ready-applies-on-head flagged a READY proven on the head'); failed++; }
w(ready, 'pkg/READY', `pkg/A7 READY. Hunks: HUNKS/a.diff.\ngit apply --check on train/4-pre ${firstSha.slice(0, 7)}: clean\n`);
if (!/^FAIL\s+ready-applies-on-head/m.test(run(ready))) { console.error('ready-applies-on-head missed a READY proven on a head that has moved'); failed++; }
w(ready, 'pkg/READY', 'pkg/A7 READY. Hunks: HUNKS/a.diff.\nchecked: applies clean on the tree as of now\n');
if (!/^FAIL\s+ready-applies-on-head/m.test(run(ready))) { console.error('ready-applies-on-head missed an apply line with no commit'); failed++; }
rmSync(ready, { recursive: true, force: true });

// Healthy controls for the C5 pair: a dispatcher that keeps the nearest answer, and a live claim that names the generation.
const healthy = mkdtempSync(join(tmpdir(), 'cvaa-c5-healthy-')); CLEAN(healthy);
w(healthy, 'tools/explore/theme/pilot.js', 'function tapAt(sx, sy) {\n  var best = null;\n  for (var i = layers.length - 1; i >= 0; i--) {\n    var l = layers[i], r = null; if (l.visible === false || !l.pick) continue;\n    r = l.' + 'pick(sx, sy, view);\n    if (r && (!best || r.d < best.d)) best = r;\n  }\n  if (best) { showCard(best); return; }\n}\n');
w(healthy, 'SESSIONS/s/SWARM/reports/W4.md', '# W4\nThe live GridAtlas (generation 202611222343) has the GRID and SUBS chips.\nThe dock is not in the live GridAtlas; it is in preview generations.\n');
const healthyOut = run(healthy);
for (const name of ['nearest-tap-wins-across-layers', 'live-names-the-generation']) if (!new RegExp(`^immune\\s+${name}`, 'm').test(healthyOut)) { console.error(`${name} did not stay silent on its healthy control`); failed++; }
rmSync(healthy, { recursive: true, force: true });
// order-never-overwritten must stay silent on the cure and on ordinary edits: the same overwrite with the
// first text put back and the second kept in a sibling file (what RELAY-1850 and RELAY-1850-A8 became), and an
// order whose title was reworded with its body kept (SUN-1's retitle).
{
  const healed = mkdtempSync(join(tmpdir(), 'cvaa-order-healed-')); CLEAN(healed); DISEASED['order-never-overwritten'](healed);
  const first = '# Relay 1850Z: B06 built, a fourth browser run granted\n\nB06 is on pkg/B06 at e69f3e0.\nThe coordinator grants one more run.\nGreen: enqueue. Red: send the images.\n';
  w(healed, 'SESSIONS/s/orders/RELAY-1850-A8.md', '# Relay 1850Z: A8 first two commits\n\nA8 has two commits on pkg/A8.\nWP01 takes them before the rules step.\n\nErratum: first written over RELAY-1850.md; restored.\n');
  w(healed, 'SESSIONS/s/orders/RELAY-1850.md', first);
  w(healed, 'SESSIONS/s/orders/SUN-1.md', '# SUN-1: the swarm as a universe\n\nline one of the order\nline two of the order\nline three of the order\n');
  execSync('git add . && git commit -q -m "202612061851: restore"', { cwd: healed, stdio: 'pipe' });
  w(healed, 'SESSIONS/s/orders/SUN-1.md', '# SUN-1: the swarm as clusters\n\nline one of the order\nline two of the order\nline three of the order\nline four added\n');
  execSync('git add . && git commit -q -m "202612061852: retitle"', { cwd: healed, stdio: 'pipe' });
  if (!/^immune\s+order-never-overwritten/m.test(run(healed))) { console.error('order-never-overwritten flagged a restored relay or a retitled order'); failed++; }
  rmSync(healed, { recursive: true, force: true });
}
// unknown-never-zero-in-code: a reviewed line marked unknown-ok, and a null-keeping class function, stay silent.
{
  const ok = mkdtempSync(join(tmpdir(), 'cvaa-unknown-ok-')); CLEAN(ok);
  w(ok, 'pilot-a.js', 'function cls(kv) { kv = +kv; if (!(kv > 0)) return null; return kv >= 350 ? 400 : 33; }\n');
  w(ok, 'pilot-b.js', 'S.minKv = ' + '+t.getAttribute("data-kv") |' + '| 0; // unknown-ok: a threshold of 0 means every voltage\n');
  if (!/^immune\s+unknown-never-zero-in-code/m.test(run(ok))) { console.error('unknown-never-zero-in-code flagged a null-keeping class or an unknown-ok line'); failed++; }
  rmSync(ok, { recursive: true, force: true });
}

// Baseline generator preserves policy, refuses fail-closed findings and never widens a ratchet.
const baseline = mkdtempSync(join(tmpdir(), 'cvaa-baseline-')); CLEAN(baseline); DISEASED['chaining-token'](baseline);
w(baseline, '.github/workflows/unpinned.yml', 'jobs:\n  x:\n    steps:\n      - uses: actions/checkout@v4\n');
w(baseline, 'cvaa.json', JSON.stringify({ custom: 'keep', allow: [{ vaccine: 'pinned-actions', max: 9, expires: '2099-01-01' }] }, null, 2) + '\n');
gitify(baseline);
try { execSync(`node ${join(here, 'inoculate.mjs')} ${baseline} --no-lock --no-write --baseline-write`, { stdio: 'pipe' }); } catch (error) { console.error(`baseline writer unexpectedly failed: ${error.stderr || error.message}`); failed++; }
try {
  const config = JSON.parse(readFileSync(join(baseline, 'cvaa.json'), 'utf8'));
  const item = config.allow?.find(value => value.vaccine === 'chaining-token');
  const warning = config.allow?.find(value => value.vaccine === 'pinned-actions');
  if (config.custom !== 'keep' || !item || item.max !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(item.expires) || warning?.max !== 1 || warning?.expires !== '2099-01-01') throw new Error('baseline preservation or entry missing');
} catch (error) { console.error(`baseline contract failed: ${error.message}`); failed++; }
const beforeGrowth = readFileSync(join(baseline, 'cvaa.json'), 'utf8');
w(baseline, '.github/workflows/202608301702-second-push.yml', 'jobs:\n  x:\n    steps:\n      - run: git push\n');
execSync('git add . && git commit -q -m "202608301702: grow fixture debt"', { cwd: baseline, stdio: 'pipe' });
let growthRejected = false;
try { execSync(`node ${join(here, 'inoculate.mjs')} ${baseline} --no-lock --no-write --baseline-write`, { stdio: 'pipe' }); } catch (error) { growthRejected = /ratchets never widen/.test(String(error.stderr || '')); }
if (!growthRejected || readFileSync(join(baseline, 'cvaa.json'), 'utf8') !== beforeGrowth) { console.error('baseline writer widened or rewrote a ratchet'); failed++; }
const bad = mkdtempSync(join(tmpdir(), 'cvaa-bad-history-')); CLEAN(bad); w(bad, '.github/workflows/202608301720-cvaa.yml', 'steps:\n  - uses: actions/checkout@0000000000000000000000000000000000000000\n  - run: node inoculate.mjs .\n'); gitify(bad, '202608301703');
try { execSync(`node ${join(here, 'inoculate.mjs')} ${bad} --no-lock --no-write --baseline-write`, { stdio: 'pipe' }); } catch {}
if (existsSync(join(bad, 'cvaa.json'))) { console.error('baseline writer grandfathered full-history-checkout'); failed++; }
for (const root of [clean, baseline, bad]) rmSync(root, { recursive: true, force: true });
console.log(failed ? `\n${failed} antibody problem(s)` : '\nall antibodies fire on disease and stay silent on health');
process.exit(failed ? 1 : 0);
