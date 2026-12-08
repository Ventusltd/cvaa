#!/usr/bin/env node
// cvaa/inoculate.mjs  —  generation 202608301440
// Runs every vaccine in vaccines/ in timestamp order against a target repo.
// Usage: node inoculate.mjs <repo-path> [--sarif out.sarif] [--no-lock]
// Exit 1 on any finding or any malformed vaccine (fail closed). Exit 0 only when immune.
import { readdirSync, readFileSync, existsSync, statSync, lstatSync, writeFileSync, appendFileSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const target = args.find(a => !a.startsWith('--')) || '.';
const sarifPath = args.includes('--sarif') ? args[args.indexOf('--sarif') + 1] : null;
const useLock = !args.includes('--no-lock');
const asJson = args.includes('--json');
const writeBaseline = args.includes('--baseline-write');
const vdir = join(here, 'vaccines');
const REQUIRED_SECTIONS = ['Disease', 'Symptom', 'Antibody', 'Dose', 'Provenance'];
const FILENAME = /^(\d{12})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const DOSES = new Set(['every-loop', 'every-deploy', 'every-commit']);
const BANNED = /\b(fetch\s*\(|XMLHttpRequest|WebSocket|child_process|worker_threads|process\.env|import\s*\(|require\s*\(|eval\s*\(|Function\s*\()/;

function frontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split('\n')) { const k = line.match(/^(\w+):\s*"?([^"#]*?)"?\s*(#.*)?$/); if (k) meta[k[1]] = k[2].trim(); }
  return meta;
}
const sha256 = s => createHash('sha256').update(s).digest('hex');

// ---- 1. load and validate registry, fail closed ----
const files = readdirSync(vdir).filter(f => f.endsWith('.md')).sort();
const lock = useLock && existsSync(join(here, 'vaccines.lock')) ? JSON.parse(readFileSync(join(here, 'vaccines.lock'), 'utf8')) : null;
const registryErrors = [];
const vaccines = [];
let lastTs = 0;
for (const f of files) {
  // Normalise CRLF on read. Every parse below (front matter, sections, the ```js block)
  // is written against LF, so a Windows checkout otherwise fails the whole registry with
  // "missing front matter" and cvaa cannot run on a developer machine at all. Normalising
  // also keeps vaccines.lock hashes identical to a LF checkout, so the lock stays portable.
  const text = readFileSync(join(vdir, f), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
  const fm = FILENAME.exec(f);
  if (!fm) { registryErrors.push(`${f}: filename must be <12 digits>-<kebab-slug>.md`); continue; }
  const ts = Number(fm[1]);
  if (ts <= lastTs) registryErrors.push(`${f}: timestamp not strictly increasing`);
  lastTs = ts;
  const meta = frontMatter(text);
  if (!meta) { registryErrors.push(`${f}: missing front matter`); continue; }
  if (meta.vaccine !== fm[2]) registryErrors.push(`${f}: front matter vaccine "${meta.vaccine}" != slug "${fm[2]}"`);
  if (meta.generation !== fm[1]) registryErrors.push(`${f}: front matter generation != filename timestamp`);
  if (!DOSES.has(meta.dose)) registryErrors.push(`${f}: dose must be one of ${[...DOSES].join('|')}`);
  for (const s of REQUIRED_SECTIONS) if (!new RegExp(`^${s}\\s*$`, 'm').test(text)) registryErrors.push(`${f}: missing section "${s}"`);
  const code = text.match(/```js\n([\s\S]*?)\n```/)?.[1] || null;
  if (!code) registryErrors.push(`${f}: no js antibody block`);
  else { const bare = code.replace(/\/(?:\\.|[^\/\n])+\/[gimsuy]*/g, '').replace(/(['"`])(?:\\.|(?!\1)[^\\\n])*\1/g, ''); if (BANNED.test(bare)) registryErrors.push(`${f}: antibody uses a banned API (${bare.match(BANNED)[1]})`); }
  if (lock) { const h = sha256(text); if (lock[f] !== h) registryErrors.push(`${f}: sha256 ${h.slice(0, 12)} not in vaccines.lock (run: node inoculate.mjs --lock)`); }
  vaccines.push({ file: f, meta, code, text });
}
if (lock) for (const k of Object.keys(lock)) if (!files.includes(k)) registryErrors.push(`vaccines.lock names ${k} which is absent`);
if (args.includes('--lock')) {
  const out = {}; for (const v of vaccines) out[v.file] = sha256(v.text);
  writeFileSync(join(here, 'vaccines.lock'), JSON.stringify(out, null, 2) + '\n'); console.log('vaccines.lock written'); process.exit(0);
}
// supersession: skip superseded vaccines, error if successor missing
const byName = Object.fromEntries(vaccines.map(v => [v.meta.vaccine, v]));
for (const v of vaccines) if (v.meta.superseded_by && !byName[v.meta.superseded_by]) registryErrors.push(`${v.file}: superseded_by ${v.meta.superseded_by} does not exist`);
if (registryErrors.length) { console.error('REGISTRY INVALID (fail closed)\n' + registryErrors.map(e => '  - ' + e).join('\n')); process.exit(1); }

// ---- 2. build a data-only context of the target repo ----
function buildContext(root) {
  const exists = p => existsSync(join(root, p));
  const read = p => readFileSync(join(root, p), 'utf8');
  const list = p => (exists(p) ? readdirSync(join(root, p)) : []);
  const size = p => statSync(join(root, p)).size;
  const sh = cmd => { try { return execSync(cmd, { cwd: root, stdio: 'pipe' }).toString().trim(); } catch { return null; } };
  const scopes = list('scope-of-works').filter(f => /^\d{12}.*\.md$/.test(f)).sort().map(f => ({ file: f, ...(frontMatter(read(`scope-of-works/${f}`)) || {}) }));
  const workflows = list('.github/workflows').filter(f => /\.ya?ml$/.test(f)).map(f => ({ file: f, text: read(`.github/workflows/${f}`) }));
  // Reusable automation contracts are deliberately data, not executable probes.
  // Antibodies can inspect these bounded JSON declarations without importing or
  // running anything owned by the target repository.
  const controlContracts = list('.cvaa/contracts').filter(f => /\.json$/.test(f)).sort().map(file => {
    const path = `.cvaa/contracts/${file}`;
    const bytes = size(path);
    if (bytes > 65536) return { file, document: null, error: `contract is ${bytes} bytes; limit is 65536` };
    try { return { file, document: JSON.parse(read(path)), error: null }; }
    catch (error) { return { file, document: null, error: `invalid JSON: ${error.message}` }; }
  });
  // GPU reuse is opt-in. Snapshot declarations and local reference presence only;
  // this does not observe whether an agent read them or contact remote runners.
  const gpuReuse = (() => {
    const path = '.cvaa/gpu-reuse.json';
    const readmeHeader = exists('README.md') ? readFileSync(join(root, 'README.md')).subarray(0, 2048).toString('utf8') : '';
    if (!exists(path)) return { present: false, readmeHeader };
    let document;
    try {
      if (size(path) > 65536) throw new Error('metadata exceeds 65536 bytes');
      document = JSON.parse(read(path));
    } catch { return { present: true, readmeHeader, error: 'metadata must be valid JSON under 65536 bytes' }; }
    const localFiles = {};
    const refs = [
      ...(Array.isArray(document?.inventory_sources) ? document.inventory_sources : []),
      ...(Array.isArray(document?.implementations) ? document.implementations.flatMap(item => [item?.script, item?.receipt]) : []),
      document?.runner_status?.source,
    ];
    for (const ref of refs) {
      if (typeof ref !== 'string' || !ref || ref.startsWith('/') || /[\\:#?]/.test(ref) || ref.split('/').some(part => !part || part === '.' || part === '..')) continue;
      try { const info = statSync(join(root, ref)); localFiles[ref] = info.isFile() && info.size > 0; }
      catch { localFiles[ref] = false; }
    }
    return { present: true, readmeHeader, document, localFiles };
  })();
  const pointerPath = ['atlas/current.json', 'current.json', 'releases/current.json'].find(exists) || null;
  const pointer = pointerPath ? JSON.parse(read(pointerPath)) : null;
  const rootDirs = readdirSync(root).filter(f => f !== '.git' && statSync(join(root, f)).isDirectory());
  const config = exists('cvaa.json') ? JSON.parse(read('cvaa.json')) : {};
  const shallowState = sh('git rev-parse --is-shallow-repository');
  const gitAvailable = shallowState !== null;
  const shallow = shallowState === 'true';
  const commitCount = gitAvailable ? Number(sh('git rev-list --count HEAD') || 0) : 0;
  // precompute anything that needs sh so the worker never gets a shell
  const checksums = {};
  if (pointer) { const dir = `atlas/releases/${pointer.release_id}`; checksums[dir] = exists(`${dir}/sha256sums.txt`) ? sh(`cd ${dir} && sha256sum -c sha256sums.txt --quiet && echo ok`) === 'ok' : null; }
  const cartridgeHashes = {};
  for (const c of pointer?.cartridges || []) if (exists(`atlas/${c.path}`)) cartridgeHashes[c.path] = { sha256: sha256(readFileSync(join(root, 'atlas', c.path))), size: size(`atlas/${c.path}`) };
  /* Executing a script the TARGET owns, with cwd set to the target, is arbitrary
     code execution from the repository under inspection - and cvaa exists to scan
     repositories it has no particular reason to trust. Every antibody is sandboxed
     (permission model, no fs, no network, 5 s cap, empty env); this one line ran
     outside all of it. It also wrote: gridatlas's `state --stdout` silently ignored
     the flag and took its normal path, which WRITES STATE.md, so a scan that
     promised --no-write rewrote a file in the repository it was inspecting.
     Off by default. --exec-target opts in; --no-write can never opt in. */
  const execTarget = args.includes('--exec-target') && !args.includes('--no-write');
  const stateFresh = execTarget && exists('STATE.md') && exists('tools/scope/loop.mjs')
    ? sh('node tools/scope/loop.mjs state --stdout') : null;
  const files = { STATE: exists('STATE.md') ? read('STATE.md') : null, index: exists('index.html') ? read('index.html') : null };
  /* A wafer estate (Quantum Star Protocol). quantum-star-protocol needs key and entanglement
     counts, bounded source texts, the last engine-runs records, data-file field names and a
     scan of publish/ for this PC's paths. All precomputed here; the antibody opens nothing. */
  const star = exists('QUANTUM-STAR-PROTOCOL.md') ? (() => {
    const j = p => { try { return JSON.parse(read(p)); } catch { return null; } };
    const K = exists('keys.json') ? j('keys.json') : null, E = exists('entangle.json') ? j('entangle.json') : null;
    const keys = K && Array.isArray(K.keys) ? { count: K.count, length: K.keys.length, max_key: K.max_key } : null;
    const entangle = E ? { generated_utc: E.generated_utc ?? null, keys: E.keys, places: E.places, resolved: E.resolved, broken: E.broken, broken_keys: Array.isArray(E.broken_keys) ? E.broken_keys.length : -1, rate: E.rate } : null;
    const sources = {};
    const want = ['pilot-rules.js', 'supernova.html', 'console.html', 'serve.mjs', ...list('wafer').filter(f => /\.(m?js|html)$/.test(f)).map(f => `wafer/${f}`), ...list('pipeline').filter(f => /\.(m?js|py)$/.test(f)).map(f => `pipeline/${f}`)];
    for (const p of want) if (exists(p) && size(p) <= 512 * 1024) sources[p] = read(p);
    const engineRuns = exists('engine-runs.jsonl') ? read('engine-runs.jsonl').split('\n').filter(Boolean).slice(-500).map(l => { try { const r = JSON.parse(l); return { module: r.module, fn: r.fn, error: r.error ?? null, schema: r.schema ?? null }; } catch { return { module: '?', fn: '?', error: null, schema: null }; } }) : [];
    const dataKeys = {}; for (const p of ['route-gridatlas.json', 'routes.json', 'engine-route.json', 'apps.json', 'qubit.json']) if (exists(p)) { const d = j(p); if (d && typeof d === 'object') dataKeys[p] = Object.keys(d); }
    const publishLeaks = []; const walk = d => { for (const f of list(d)) { const p = `${d}/${f}`; if (statSync(join(root, p)).isDirectory()) walk(p); else if (size(p) <= 16 * 1024 * 1024 && /C:[\\/]Users/.test(readFileSync(join(root, p), 'latin1'))) publishLeaks.push(p); } };
    if (exists('publish')) walk('publish');
    // Conservation: every snapshot's MANIFEST.json re-hashed, the sleep file beside the estate, and the current counts the protocol's numbers lines must match.
    const snapshots = list('versions').filter(s => exists(`versions/${s}/MANIFEST.json`)).sort().map(stamp => {
      const m = j(`versions/${stamp}/MANIFEST.json`); const files = m && m.files && typeof m.files === 'object' ? Object.entries(m.files) : null;
      if (!files) return { stamp, files: 0, missing: [], mismatched: [], unreadable: true };
      const missing = [], mismatched = [];
      for (const [rel, h] of files) { const p = `versions/${stamp}/${rel}`; if (!exists(p)) missing.push(rel); else if (sha256(readFileSync(join(root, p))) !== h) mismatched.push(rel); }
      return { stamp, files: files.length, missing, mismatched, unreadable: false };
    });
    const parent = join(root, '..');
    const sleepFiles = readdirSync(parent).filter(f => /^CPU-WORLD-SLEEP-.*\.md$/.test(f)).map(f => ({ file: f, mtime: statSync(join(parent, f)).mtime.toISOString(), text: readFileSync(join(parent, f), 'utf8') }));
    const RG = exists('route-gridatlas.json') ? j('route-gridatlas.json') : null, ER = exists('engine-route.json') ? j('engine-route.json') : null;
    const current = { keys: keys ? keys.count : null, places: entangle ? entangle.places : null, atlas_unique: RG && Array.isArray(RG.keys) ? RG.keys.length : null,
      modules: ER && ER.modules ? Object.keys(ER.modules).length : null, modules_on_wafer: ER && ER.modules ? Object.values(ER.modules).filter(m => m && Array.isArray(m.keys) && m.keys.length).length : null };
    return { keys, entangle, sources, engineRuns, dataKeys, publishLeaks, snapshots, sleepFiles, protocol: read('QUANTUM-STAR-PROTOCOL.md'), current };
  })() : null;
  /* Cells that compute (law L26, L27; Faraday entries 16 to 19). cells-compute-or-say-programmable needs the
     last result of the proof, the text of the proof's own test, and every line on a served page that says the
     dots compute. All precomputed here; the antibody opens nothing. */
  const cells = (() => {
    const j = p => { try { return JSON.parse(read(p)); } catch { return null; } };
    const R = exists('apparatus/cells.result.json') ? j('apparatus/cells.result.json') : null;
    const result = R ? { ran: R.ran ?? null, failed: R.failed, checks: Array.isArray(R.checks) ? R.checks.map(c => ({ name: String(c.name), pass: c.pass === true })) : [],
      sums_checked: R.adder4?.sums_checked ?? null, wrong: R.adder4?.wrong ?? null } : null;
    const test = exists('apparatus/cells.test.mjs') && size('apparatus/cells.test.mjs') <= 256 * 1024 ? read('apparatus/cells.test.mjs') : null;
    const apparatus = exists('apparatus/cells.mjs') && size('apparatus/cells.mjs') <= 256 * 1024 ? read('apparatus/cells.mjs') : null;
    // a served page claiming the dots compute: look in html at the root and one level down, bounded
    const claims = []; const CLAIM = /\b(dots?|cells?|pixels?|particles?|kuiper|wafer)\b[^.\n<]{0,80}\b(computes?|calculates?|is a (cpu|computer|processor))\b/i;
    const pages = [...list('.').filter(f => f.endsWith('.html')), ...list('.').filter(d => { try { return statSync(join(root, d)).isDirectory() && !d.startsWith('.'); } catch { return false; } })
      .flatMap(d => list(d).filter(f => f.endsWith('.html')).map(f => `${d}/${f}`))].slice(0, 400);
    for (const p of pages) { if (size(p) > 2 * 1024 * 1024) continue; const visible = read(p).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
      const m = visible.match(CLAIM); if (m) claims.push({ page: p, text: m[0].trim().slice(0, 120) }); }
    return (result || test || apparatus || claims.length) ? { result, test, apparatus, claims } : null;
  })();
  // The live attestation, parsed. attestation-freshness used to infer freshness
  // from commit prose because it had no way to read this; antibodies are sandboxed
  // and see only what the context carries.
  /* The record of rollback drills that were actually run. rollback-exercised used to
     infer this from commit subjects, which is why a commit describing a rollback
     design satisfied it. Antibodies are sandboxed, so the context must carry it. */
  const rollbackDrills = exists('atlas/state/rollback-drills.json')
    ? (() => { try { return JSON.parse(read('atlas/state/rollback-drills.json')); } catch { return null; } })()
    : null;
  const liveSet = exists('atlas/state/live-set.json')
    ? (() => { try { return JSON.parse(read('atlas/state/live-set.json')); } catch { return null; } })()
    : null;
  /* What the session memory store claims to contain, parsed. memory-store-complete
     compares it against the parquet files actually present; the alternative - counting
     files, or reading a README - measures the store against itself and can never see a
     session that was never converted at all. */
  const memoryManifest = exists('logs/reports/memory-manifest.json')
    ? (() => { try { return JSON.parse(read('logs/reports/memory-manifest.json')); } catch { return null; } })()
    : null;
  /* The trillion loop (trillion-loop, doses D1 to D9). Nine defects that keep returning in
     different costumes. Eight of them are answered from bounded source text; the ninth - a
     machine path or an account name in a file bound for a public repository - is answered
     HERE and as LOCATIONS ONLY, so neither this context nor any antibody output ever carries
     the offending value and cvaa's own CI log stays safe to publish. The patterns name
     nobody: they match the shape of a home directory, never a person. The antibody opens
     nothing. */
  const loops = (() => {
    const SKIP = /(^|\/)(\.git|node_modules|__pycache__|\.venv|venv|\.tox|dist|build|vendor|coverage|\.mypy_cache|\.pytest_cache|\.next|target)$/;
    const CODE = /\.(py|mjs|cjs|js|ts)$/;
    const TEXT = /\.(md|txt|rst|ya?ml)$/;
    const BINARY = /\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|gz|tgz|tar|7z|woff2?|ttf|otf|eot|mp4|mp3|wav|wasm|pyc|exe|dll|so|dylib|parquet|duckdb|db|sqlite3?|pack|idx|bin|npy|npz)$/i;
    const HOME_A = /[A-Za-z]:[\\/](?:Users|users|USERS|home|Home)[\\/][^\\/\r\n\s"'<>|)\]]+/;
    const HOME_B = /(?:^|[\s"'(=:,[])\/(?:home|Users)\/[^\/\r\n\s"'<>|)\]]+\//;
    const sources = {}; const leaks = [];
    // 16 MiB, not 4 (7 December 2026): cosmic carries 6.65 MiB of code and text in 605 files, and at 4 MiB the read stopped
    // inside tools/explore/theme/, so unknown-never-zero-in-code and the trillion loop skipped about 2.65 MiB (115 files)
    // without saying so whenever they had findings elsewhere; any growth earlier in the walk (a workflow step) pushed more
    // files out. Coverage must not fall silently. Past 16 MiB the trillion loop's D0 line still says the read was cut.
    let scanned = 0, oversize = 0, budget = 16 * 1024 * 1024, files = 0, leakFiles = 0, truncated = false;
    const walk = dir => {
      let entries; try { entries = readdirSync(join(root, dir || '.')); } catch { return; }
      for (const f of entries.sort()) {
        const rel = dir ? `${dir}/${f}` : f;
        if (SKIP.test(rel)) continue;
        let st; try { st = statSync(join(root, rel)); } catch { continue; }
        if (st.isDirectory()) { walk(rel); continue; }
        files++;
        if (files > 20000) { truncated = true; return; }
        if (CODE.test(f) || TEXT.test(f)) {
          if (st.size > 192 * 1024) oversize++;
          else if (budget - st.size < 0) truncated = true;
          else { try { sources[rel] = read(rel); budget -= st.size; scanned++; } catch { oversize++; } }
        }
        if (!BINARY.test(f) && st.size <= 8 * 1024 * 1024 && leaks.length < 300) {
          let raw; try { raw = readFileSync(join(root, rel), 'latin1'); } catch { continue; }
          if (!HOME_A.test(raw) && !HOME_B.test(raw)) continue;
          leakFiles++;
          const ls = raw.split('\n');
          for (let i = 0; i < ls.length && leaks.length < 300; i++)
            if (HOME_A.test(ls[i]) || HOME_B.test(ls[i])) leaks.push({ path: rel, line: i + 1 });
        }
      }
    };
    walk('');
    return { sources, leaks, scanned, oversize, files, leakFiles, truncated };
  })();
  /* The Kuiper editions (kuiper-belt, NL-010, 1-2 November 2026): one dated folder per edition under editions/, the
     pointer editions/index.html, a page whose KY_EDITION must equal the manifest's edition and every data file's, module
     records whose reads/writes are literals, GREEN.md rows naming the manifest a release may ship, and git history
     saying whether a folder changed after the pointer named it. All precomputed here; antibodies open nothing. */
  const kuiper = (() => {
    const EDS = 'editions';
    if (!exists(EDS)) return null;
    const j = p => { try { return JSON.parse(read(p)); } catch { return null; } };
    const pointerText = exists(`${EDS}/index.html`) && size(`${EDS}/index.html`) <= 65536 ? read(`${EDS}/index.html`) : '';
    const pointerStamps = [...pointerText.matchAll(/(?:url=|href="|replace\(')(\d{12})\//g)].map(m => m[1]);
    const folders = list(EDS).filter(f => /^\d{12}$/.test(f) && statSync(join(root, EDS, f)).isDirectory()).sort();
    const editions = folders.map(stamp => {
      const d = `${EDS}/${stamp}`;
      const page = exists(`${d}/index.html`) && size(`${d}/index.html`) <= 4 * 1024 * 1024 ? read(`${d}/index.html`) : '';
      const kyEdition = (page.match(/const KY_EDITION = '(\d{12})'/) || [])[1] || null;
      const mp = `${d}/modules.json`;
      const manifest = exists(mp) && size(mp) <= 4 * 1024 * 1024 ? j(mp) : null;
      const manifestSha = exists(mp) ? sha256(readFileSync(join(root, mp))) : null;
      const records = manifest && Array.isArray(manifest.modules) ? manifest.modules.filter(r => r && typeof r === 'object')
        .map(r => ({ id: String(r.id), reads: Array.isArray(r.reads) ? r.reads.map(String) : [], writes: Array.isArray(r.writes) ? r.writes.map(String) : [] })) : [];
      const dataStamps = list(`${d}/data`).filter(f => f.endsWith('.json')).sort().map(f => {
        const o = size(`${d}/data/${f}`) <= 16 * 1024 * 1024 ? j(`${d}/data/${f}`) : null;
        return { file: `data/${f}`, edition: o && typeof o === 'object' && o.edition != null ? String(o.edition) : null };
      });
      const greenPath = [`${d}/GREEN.md`, `${d}/handoff/10-integration/GREEN.md`].find(exists) || null;
      const greenHashes = greenPath && size(greenPath) <= 1024 * 1024 ? [...read(greenPath).matchAll(/`([0-9a-f]{12,64})/g)].map(m => m[1]) : [];
      let release = null;   // the first commit whose pointer named this folder, and every later commit that touched it
      if (gitAvailable && !shallow) {
        const first = (sh(`git log --format=%H --reverse -S"url=${stamp}/" -- ${EDS}/index.html`) || '').split('\n')[0];
        if (first) { const later = sh(`git log --format=%h%x09%s ${first}..HEAD -- ${d}`) || ''; release = { commit: first.slice(0, 7), later: later ? later.split('\n').map(l => l.split('\t')) : [] }; }
      }
      return { stamp, kyEdition, manifestEdition: manifest && manifest.edition != null ? String(manifest.edition) : null, manifestSha, records, dataStamps,
        green: greenPath ? { path: greenPath, hashes: greenHashes } : null, release };
    });
    return { pointerStamps, editions };
  })();
  /* K1, the not-public names (kuiper-belt tools/check_proof.py leaks(), LINK-RULE.md 5). The digests come from the
     target's own list; every token of every tracked text file is hashed as leaks() hashes it (whole, without trailing
     dots, after its last slash, lower-cased, sha256 cut to 24 hex). LOCATIONS ONLY leave this builder: neither the
     context nor any finding carries a matched token. */
  const k1 = (() => {
    let digests = null, source = null;
    if (exists('.cvaa/not-public.digests')) { source = '.cvaa/not-public.digests'; digests = new Set(read(source).split('\n').map(s => s.trim()).filter(s => /^[0-9a-f]{24}$/.test(s))); }
    else if (exists('tools/check_proof.py')) { const m = read('tools/check_proof.py').match(/NOT_PUBLIC\s*=\s*\{([\s\S]*?)\}/); if (m) { source = 'tools/check_proof.py'; digests = new Set([...m[1].matchAll(/'([0-9a-f]{24})'/g)].map(x => x[1])); } }
    if (!digests || !digests.size) return null;
    const BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|tgz|tar|7z|woff2?|ttf|otf|eot|mp4|mp3|wav|wasm|pyc|exe|dll|so|dylib|parquet|duckdb|db|sqlite3?|pack|idx|bin|npy|npz)$/i;
    const SKIP = /(^|\/)(\.git|node_modules|__pycache__)(\/|$)/;
    let files = gitAvailable ? (sh('git ls-files -z') || '').split('\0').filter(Boolean) : null;
    if (!files) { files = []; const walk = dir => { for (const f of list(dir || '.')) { const rel = dir ? `${dir}/${f}` : f; if (SKIP.test(rel)) continue; try { statSync(join(root, rel)).isDirectory() ? walk(rel) : files.push(rel); } catch {} } }; walk(''); }
    const memo = new Map();
    const hit = tok => { if (memo.has(tok)) return memo.get(tok); let r = false; for (const t of new Set([tok, tok.replace(/\.+$/, ''), tok.slice(tok.lastIndexOf('/') + 1)])) if (digests.has(sha256(t.toLowerCase()).slice(0, 24))) { r = true; break; } memo.set(tok, r); return r; };
    const hits = []; let scanned = 0, skipped = [];
    for (const rel of files) {
      if (BINARY.test(rel) || SKIP.test(rel)) continue;
      let st; try { st = statSync(join(root, rel)); } catch { continue; }
      if (!st.isFile()) continue;
      if (st.size > 8 * 1024 * 1024) { skipped.push(rel); continue; }
      const lines = readFileSync(join(root, rel), 'utf8').split('\n'); scanned++;
      for (let i = 0; i < lines.length && hits.length < 200; i++) { let found = false; for (const tok of new Set(lines[i].match(/[A-Za-z0-9_][A-Za-z0-9_.-]*/g) || [])) if (hit(tok)) { found = true; break; } if (found) hits.push({ path: rel, line: i + 1 }); }
    }
    return { source, digests: digests.size, scanned, skipped, hits };
  })();
  /* The posting flag (neural-link PROTOCOL.md, LINK-RULE.md 1): a gh api comment post whose body flag is lower-case
     sends the literal text "@file". Lines in text and script sources that carry the lower-case form and not the
     upper-case one, as locations. */
  const postFlag = (() => {
    const LOWER = /\bgh api\b[^\n]*\s-f\s+body=@/, UPPER = /\s-F\s+body=@/;
    const out = []; const sources = { ...loops.sources };
    const SKIP = /(^|\/)(\.git|node_modules|__pycache__|\.venv|venv|dist|build|vendor)(\/|$)/;
    const walk = dir => { for (const f of list(dir || '.')) { const rel = dir ? `${dir}/${f}` : f; if (SKIP.test(rel)) continue; let st; try { st = statSync(join(root, rel)); } catch { continue; } if (st.isDirectory()) walk(rel); else if (/\.(sh|bash|cjs|mjs)$/.test(f) && st.size <= 192 * 1024 && !(rel in sources)) { try { sources[rel] = read(rel); } catch {} } } };
    walk('');
    for (const [rel, text] of Object.entries(sources)) { const ls = text.split('\n'); for (let i = 0; i < ls.length && out.length < 200; i++) if (LOWER.test(ls[i]) && !UPPER.test(ls[i])) out.push({ path: rel, line: i + 1 }); }
    return out;
  })();
  /* Multi-agent session records (neural-link SESSIONS/<session>/, owner-filed vaccines 202612060144 to
     202612060153). The repo-wide text budget in `loops` is spent long before SESSIONS/ in a large link
     repository, so the session records get their own bounded read: the Markdown files of each session folder
     and of its CARRY/OUTBOX-SNAPSHOT/ and outbox/ folders, 192 KB a file, 4 MB in all. */
  const sessions = (() => {
    if (!exists('SESSIONS')) return null;
    const sources = {}; let budget = 4 * 1024 * 1024, truncated = false;
    for (const s of list('SESSIONS').sort()) {
      for (const sub of ['', '/CARRY/OUTBOX-SNAPSHOT', '/outbox']) {
        const d = `SESSIONS/${s}${sub}`;
        let isDir = false; try { isDir = statSync(join(root, d)).isDirectory(); } catch {}
        if (!isDir) continue;
        for (const f of list(d).sort()) {
          if (!f.endsWith('.md')) continue;
          const p = `${d}/${f}`; let st; try { st = statSync(join(root, p)); } catch { continue; }
          if (!st.isFile() || st.size > 192 * 1024) continue;
          if (budget - st.size < 0) { truncated = true; continue; }
          try { sources[p] = read(p); budget -= st.size; } catch {}
        }
      }
    }
    return { sources, truncated };
  })();
  /* Self-grading checks and stale READY records (vaccines 202612062120 and 202612062121, swarm of 6 December 2026).
     One bounded walk, any depth. checkSources: test files (test_*.py, *_test.py, test*.mjs/js, *.test.*, *.spec.*) that
     DEFINE a helper taking both a result and an expected-failure flag, whole, 512 KB a file, 6 MB in all, because the
     repo-wide `loops` read stops at 192 KB a file and its budget is gone before a deep test folder. readyRecords: files
     named READY, READY.md or READY.txt, 64 KB a file, 400 files. Data only; the antibodies open nothing. */
  const { checkSources, readyRecords } = (() => {
    const SKIP = /(^|\/)(\.git|node_modules|__pycache__|\.venv|venv|\.tox|dist|build|vendor|coverage|\.mypy_cache|\.pytest_cache|\.next|target)$/;
    const TEST = /^(test_[\w.-]*\.py|[\w.-]+_test\.py|test[\w.-]*\.m?js|[\w.-]+\.(test|spec)\.m?js)$/;
    const HELPER = /(?:\bdef\s+\w+\s*\(|\bfunction\s+\w+\s*\(|\b\w+\s*=\s*(?:async\s*)?\()[^)]*\b(?:built|expected|expect|xfail|pending|known|waiting|landed)\s*=/;
    const READY = /^READY(\.(md|txt))?$/i;
    const sources = {}, ready = []; let budget = 6 * 1024 * 1024, tests = 0, truncated = false, seen = 0;
    const walk = dir => {
      let entries; try { entries = readdirSync(join(root, dir || '.')); } catch { return; }
      for (const f of entries.sort()) {
        const rel = dir ? `${dir}/${f}` : f;
        if (SKIP.test(rel)) continue;
        let st; try { st = statSync(join(root, rel)); } catch { continue; }
        if (st.isDirectory()) { walk(rel); continue; }
        if (++seen > 50000) { truncated = true; return; }
        if (TEST.test(f)) {
          tests++;
          if (st.size > 512 * 1024) { truncated = true; continue; }
          let text; try { text = read(rel); } catch { continue; }
          if (!HELPER.test(text)) continue;
          if (budget - st.size < 0) { truncated = true; continue; }
          sources[rel] = text; budget -= st.size;
        } else if (READY.test(f) && st.size <= 64 * 1024 && ready.length < 400) {
          try { ready.push({ path: rel, text: read(rel) }); } catch {}
        }
      }
    };
    walk('');
    return { checkSources: { sources, tests, truncated }, readyRecords: ready };
  })();
  /* Test runs as written down (owner addendum 33, VACCINE-5 lane C2, 6 December 2026; vaccines
     wrapper-exits-with-test-status and browser-suite-only-through-queue). Shell scripts are not in `loops`
     (code and text only), and in a link repository the commands agents copy sit deep under SESSIONS/, past
     the `loops` budget. So, bounded and data only: the text of every .sh/.bash file (192 KB a file, 2 MB in
     all); every line that names pytest or playwright in Markdown, text, YAML, shell and Makefiles (512 KB a
     file, 2,000 lines kept, 400 characters a line); and the text of the Python test files and conftest.py
     files (512 KB a file, 4 MB in all), so an antibody can tell which suites start a browser. */
  const tests = (() => {
    const SKIP = /(^|\/)(\.git|node_modules|__pycache__|\.venv|venv|\.tox|dist|build|vendor|coverage|\.mypy_cache|\.pytest_cache|\.next|target)$/;
    const SHELL = /\.(sh|bash)$/, LINES = /(\.(md|txt|ya?ml|sh|bash|mk)|^Makefile)$/, PY = /^(test_[^/]*|[^/]*_test|conftest)\.py$/;
    const CMD = /\b(pytest|playwright)\b/;
    const shells = {}, python = {}, lines = [];
    let shellBudget = 2 * 1024 * 1024, pyBudget = 4 * 1024 * 1024, files = 0, truncated = false;
    const walk = dir => {
      let entries; try { entries = readdirSync(join(root, dir || '.')); } catch { return; }
      for (const f of entries.sort()) {
        const rel = dir ? `${dir}/${f}` : f;
        if (SKIP.test(rel)) continue;
        let st; try { st = statSync(join(root, rel)); } catch { continue; }
        if (st.isDirectory()) { walk(rel); continue; }
        if (!SHELL.test(f) && !LINES.test(f) && !PY.test(f)) continue;
        if (++files > 20000) { truncated = true; return; }
        if (st.size > 512 * 1024) continue;
        let text; try { text = read(rel); } catch { continue; }
        if (SHELL.test(f) && st.size <= 192 * 1024) { if (shellBudget - st.size < 0) truncated = true; else { shells[rel] = text; shellBudget -= st.size; } }
        if (PY.test(f)) { if (pyBudget - st.size < 0) truncated = true; else { python[rel] = text; pyBudget -= st.size; } }
        if (LINES.test(f) && CMD.test(text)) { const ls = text.split('\n'); for (let i = 0; i < ls.length; i++) if (CMD.test(ls[i])) { if (lines.length >= 2000) { truncated = true; break; } lines.push({ path: rel, line: i + 1, text: ls[i].slice(0, 400) }); } }
      }
    };
    walk('');
    return { shells, python, lines, truncated };
  })();
  /* Order and relay records (order-never-overwritten; neural-link RELAY-1850 erratum, 6 December 2026). Two
     writers filing in the same minute chose the same name and the second replaced the first. A snapshot holds only
     the survivor, so the history is read here: every version of every tracked orders/*.md or RELAY-*.md that a
     commit modified, and for each modification that changed the title line and kept under half of the earlier
     version's lines, whether the replaced text still lives in a file of the same folder. git runs with an argument
     list, never a shell, because the paths come from the repository under inspection. Bounded: 300 files, the last
     60 versions of each. The antibody opens nothing. */
  const orders = (() => {
    if (!gitAvailable) return null;
    const git = (...a) => { try { return execFileSync('git', a, { cwd: root, stdio: 'pipe', maxBuffer: 64 * 1024 * 1024 }).toString(); } catch { return null; } };
    const isOrder = p => /(^|\/)orders\/[^/]+\.md$/.test(p) || /(^|\/)RELAY-[^/]+\.md$/.test(p);
    const tracked = (git('ls-files', '-z') || '').split('\0').filter(isOrder);
    if (!tracked.length) return null;
    const spec = [':(glob)**/orders/*.md', ':(glob)**/RELAY-*.md'];
    const changedAll = [...new Set((git('log', '--format=', '--diff-filter=M', '--name-only', '--', ...spec) || '').split('\n').filter(p => p && isOrder(p)))].sort();
    const changed = changedAll.slice(0, 300);
    const lineSet = t => new Set(t.split('\n').map(l => l.trim()).filter(l => l.length > 3));
    const kept = (a, b) => { const A = lineSet(a); if (!A.size) return 1; const B = lineSet(b); let n = 0; for (const l of A) if (B.has(l)) n++; return n / A.size; };
    const title = t => (t.split('\n').find(l => l.trim()) || '').trim().slice(0, 120);
    const now = new Map(); const current = p => { if (!now.has(p)) { let t = ''; try { t = read(p); } catch {} now.set(p, t); } return now.get(p); };
    const events = [];
    for (const p of changed) {
      const shas = (git('log', '--reverse', '--format=%H', '--', p) || '').split('\n').filter(Boolean).slice(-60);
      let prev = null;
      for (const sha of shas) {
        const text = git('show', `${sha}:${p}`);
        if (text === null) { prev = null; continue; }
        if (prev && title(prev.text) !== title(text)) {
          const k = kept(prev.text, text);
          if (k < 0.5) {
            const dir = p.slice(0, p.lastIndexOf('/') + 1);
            const recovered = tracked.filter(q => q.startsWith(dir) && !q.slice(dir.length).includes('/')).find(q => kept(prev.text, current(q)) >= 0.5) || null;
            events.push({ path: p, lost: prev.sha.slice(0, 7), by: sha.slice(0, 7), lostTitle: title(prev.text), newTitle: title(text), kept: Math.round(k * 100), recovered });
          }
        }
        prev = { sha, text };
      }
    }
    return { tracked: tracked.length, changed: changedAll.length, truncated: changedAll.length > changed.length, events, shallow };
  })();
  const commits = (sh("git log --format=%H%x09%an%x09%aI%x09%s -200") || "").split("\n").filter(Boolean).map(l => { const [sha, author, date, subject] = l.split("\t"); return { sha, author, date, subject, generation: (subject.match(/^(\d{12})/) || [])[1] || null, bot: /noreply|bot|\[bot\]/.test(author + (sh(`git log -1 --format=%ae ${sha}`) || "")) }; });
  const registry = vaccines.map(v => ({ file: v.file, ...v.meta, code: v.code }));
  return { scopes, workflows, controlContracts, gpuReuse, pointer, pointerPath, liveSet, rollbackDrills, memoryManifest, rootDirs, config, checksums, cartridgeHashes, stateFresh, files, star, cells, loops, kuiper, k1, postFlag, sessions, checkSources, readyRecords, tests, orders, registry, commits, shallow, gitAvailable, commitCount, exists: null };
}
const ctx = buildContext(target);
/* Test files, read on their own budget (browser-tests-wait-on-condition, gesture-gaps-in-milliseconds; VACCINE-5
   lane C3, 6 December 2026). The repo-wide budget in `loops` is spent before tools/explore/theme/ in a current
   cosmic tree (19 of 40 test files missing), and a rule that counts test lines must see every test file or say
   it did not. Test-named files only (test_*.py|mjs|cjs|js|ts, *_test.py, *.spec.*, *.test.*, conftest.py),
   192 KB a file, 4 MB in all; `truncated` and `oversize` let the antibody refuse to call a partial read immune. */
ctx.timing = (() => {
  const SKIP = /(^|\/)(\.git|node_modules|__pycache__|\.venv|venv|\.tox|dist|build|vendor|coverage|\.mypy_cache|\.pytest_cache|\.next|target)$/;
  const TEST = /(^|\/)(test_[^/]*\.(py|mjs|cjs|js|ts)|[^/]*_test\.py|[^/]*\.(spec|test)\.(mjs|cjs|js|ts)|conftest\.py)$/;
  const tests = {}; let budget = 4 * 1024 * 1024, seen = 0, oversize = 0, truncated = false;
  const walk = dir => {
    let entries; try { entries = readdirSync(join(target, dir || '.')); } catch { return; }
    for (const f of entries.sort()) {
      const rel = dir ? `${dir}/${f}` : f;
      if (SKIP.test(rel)) continue;
      let st; try { st = statSync(join(target, rel)); } catch { continue; }
      if (st.isDirectory()) { walk(rel); continue; }
      if (!TEST.test(rel)) continue;
      seen++;
      if (st.size > 192 * 1024) { oversize++; continue; }
      if (budget - st.size < 0) { truncated = true; continue; }
      try { tests[rel] = readFileSync(join(target, rel), 'utf8'); budget -= st.size; } catch { oversize++; }
    }
  };
  walk('');
  return { tests, seen, oversize, truncated };
})();
const existsList = new Set(); // antibodies get an exists() built from a snapshot, not the fs
const snapshot = (function walk(dir, prefix = '') { for (const f of readdirSync(dir)) { if (f === '.git' || f === 'node_modules') continue; const p = join(dir, f); const rel = prefix + f; existsList.add(rel); if (statSync(p).isDirectory()) walk(p, rel + '/'); } return existsList; })(target);
ctx.paths = [...snapshot];
// Only scoped federation consumers need this data-only metadata. No Parquet body reads.
if (ctx.paths.includes('config/national-roads-federation-plan.json') || ctx.controlContracts.some(c => c.file === 'static-federation.json')) {
  const local = ctx.paths.filter(p => p.endsWith('.parquet'));
  const files = []; let complete = local.length <= 200000;
  if (complete) for (const path of local) {
    try { const st = lstatSync(join(target, path)); files.push({path, bytes: st.size, regular: st.isFile()}); }
    catch { complete = false; }
  }
  ctx.federationFiles = {complete, files};
}
/* Taps and live claims (nearest-tap-wins-across-layers, live-names-the-generation; VACCINE-5 lane C5, 6 December
   2026). One bounded walk, any depth, because the repo-wide `loops` budget is spent before tools/explore/theme/ in a
   cosmic tree and before SESSIONS/<session>/<swarm>/reports/ in the link repository. taps: the whole text of every
   script (.js, .mjs, .cjs, .ts; not test files) that calls `.pick(`, 1 MB a file, 8 MB in all. liveLines: every line of
   Markdown or text that carries the word "live", 1 MB a file, 20,000 lines kept, 400 characters a line. `truncated`
   lets an antibody refuse to call a partial read immune. Data only; the antibodies open nothing. */
const { taps, liveLines } = (() => {
  const SKIP = /(^|\/)(\.git|node_modules|__pycache__|\.venv|venv|\.tox|dist|build|vendor|coverage|\.mypy_cache|\.pytest_cache|\.next|target)$/;
  const SCRIPT = /\.(m?js|cjs|ts)$/, TEST = /(^|\/)(test_[^/]*|[^/]*\.(test|spec)\.[^/]*)$/, PROSE = /\.(md|txt)$/;
  const scripts = {}, lines = []; let budget = 8 * 1024 * 1024, tapsTruncated = false, linesTruncated = false, scanned = 0;
  const walk = dir => {
    let entries; try { entries = readdirSync(join(target, dir || '.')); } catch { return; }
    for (const f of entries.sort()) {
      const rel = dir ? `${dir}/${f}` : f;
      if (SKIP.test(rel)) continue;
      let st; try { st = statSync(join(target, rel)); } catch { continue; }
      if (st.isDirectory()) { walk(rel); continue; }
      const script = SCRIPT.test(f) && !TEST.test(rel), prose = PROSE.test(f);
      if (!script && !prose) continue;
      if (st.size > 1024 * 1024) { if (script) tapsTruncated = true; else linesTruncated = true; continue; }
      let text; try { text = readFileSync(join(target, rel), 'utf8'); } catch { continue; }
      scanned++;
      if (script) {
        if (!/\.pick\s*\(/.test(text)) continue;
        if (budget - st.size < 0) { tapsTruncated = true; continue; }
        scripts[rel] = text; budget -= st.size;
      } else if (/\blive\b/i.test(text)) {
        const ls = text.split('\n');
        for (let i = 0; i < ls.length; i++) if (/\blive\b/i.test(ls[i])) { if (lines.length >= 20000) { linesTruncated = true; break; } lines.push({ path: rel, line: i + 1, text: ls[i].slice(0, 400) }); }
      }
    }
  };
  walk('');
  return { taps: { sources: scripts, truncated: tapsTruncated, scanned }, liveLines: { lines, truncated: linesTruncated } };
})();
ctx.taps = taps; ctx.liveLines = liveLines;

/* Drone View, the GridAtlas way (GRIDATLAS-WAY.md rules 1 to 8; swarm of 6-7 December 2026, lane IG4, owner addenda 53
   and 54). Two kinds of target. A cosmic source tree (tools/explore/theme/pilot.html): the pointer
   tools/explore/theme/pilot-live.json, the pylon module, the state file, and git history of the pointer, the test files,
   the ratchet files and the pylon code. A built site (a folder holding pilot-generations.json, at its root, under
   explore-code/ or _site/explore-code/): every generation folder pilot-<YYYYMMDDHHMM>-<sha7>/ and the live copy pilot/,
   each hashed the way tools/explore/ci/drone_fast.py hashes it (sorted relative paths, each with the SHA-256 of its
   bytes), so the antibody compares what the deploy recorded with what is there. git runs with argument lists, never a
   shell. Bounded: 400 MB hashed per site, 4,000 files a generation, 150 test commits, 400 diff lines a commit. Data only;
   the antibodies open nothing. */
ctx.droneView = (() => {
  const T = 'tools/explore/theme';
  const ex = p => existsSync(join(target, p));
  const rd = (p, max = 1024 * 1024) => { try { const st = statSync(join(target, p)); if (!st.isFile() || st.size > max) return null; return readFileSync(join(target, p), 'utf8'); } catch { return null; } };
  const git = (...a) => { try { return execFileSync('git', a, { cwd: target, stdio: 'pipe', maxBuffer: 64 * 1024 * 1024 }).toString(); } catch { return null; } };
  const tree = ex(`${T}/pilot.html`);
  const GEN = /^pilot-(\d{12}-[0-9a-f]{7})$/;
  // ---- built sites
  const sites = [];
  let hashBudget = 400 * 1024 * 1024, hashTruncated = false;
  const cmpParts = (a, b) => { const A = a.split('/'), B = b.split('/'); for (let i = 0; i < Math.min(A.length, B.length); i++) if (A[i] !== B[i]) return A[i] < B[i] ? -1 : 1; return A.length - B.length; };
  const digestOf = (dir, perFile) => {
    const files = [];
    const walk = rel => { let es; try { es = readdirSync(join(dir, rel || '.')); } catch { return; } for (const f of es) { const r = rel ? `${rel}/${f}` : f; let st; try { st = statSync(join(dir, r)); } catch { continue; } if (st.isDirectory()) walk(r); else if (st.isFile()) files.push([r, st.size]); if (files.length > 4000) return; } };
    walk('');
    if (files.length > 4000) return { digest: null, files: files.length, why: 'over 4,000 files' };
    files.sort((x, y) => cmpParts(x[0], y[0]));
    const h = createHash('sha256');
    for (const [r, size] of files) {
      if ((hashBudget -= size) < 0) { hashTruncated = true; return { digest: null, files: files.length, why: 'hash budget spent' }; }
      const fh = createHash('sha256').update(readFileSync(join(dir, r))).digest('hex');
      if (perFile) perFile[r] = fh;
      h.update(r + '\0' + fh + '\n');
    }
    return { digest: h.digest('hex'), files: files.length };
  };
  const peek = (dir, perFile) => {
    let buildSha = null, absLive = 0, hasIndex = false, manifest = null, drawn = null;
    // GV1's seal (drone_seal.py): manifest.json, written once at publication: every file's SHA-256, the modules, the
    // preservation record (changes: inherits, inherited, changed, added, removed), and optional drawn counts.
    try {
      const raw = readFileSync(join(dir, 'manifest.json'));
      if (raw.length <= 4 * 1024 * 1024) {
        const m = JSON.parse(raw.toString('utf8')); const want = m.files || {};
        const bad = Object.keys(want).filter(f => f !== 'manifest.json' && perFile && perFile[f] !== want[f]).slice(0, 20);
        const unlisted = perFile ? Object.keys(perFile).filter(f => f !== 'manifest.json' && !(f in want)).slice(0, 20) : [];
        const ch = m.changes || {};
        manifest = { sha256: createHash('sha256').update(raw).digest('hex'), generation: m.generation || null, files: Object.keys(want).length, bad, unlisted,
          cartridges: Object.fromEntries((m.cartridges || []).map(c => [c.file, c.sha256])),
          changes: { inherits: ch.inherits ?? null, removed: ch.removed || [], rulings: ch.rulings || ch.removed_rulings || {} },
          drawn: m.drawn || null };
      }
    } catch {}
    try { drawn = JSON.parse(readFileSync(join(dir, 'drawn.json'), 'utf8')); } catch {}
    let look = null;
    try { const raw = readFileSync(join(dir, 'look.json')); if (raw.length <= 2 * 1024 * 1024) look = JSON.parse(raw.toString('utf8')); } catch {}
    try { buildSha = JSON.parse(readFileSync(join(dir, 'build.json'), 'utf8')).sha || null; } catch {}
    try { const html = readFileSync(join(dir, 'index.html'), 'utf8'); hasIndex = true; absLive = (html.match(/(?:["'(]\/explore-code\/pilot\/|["'(]\.\.\/pilot\/)/g) || []).length; } catch {}
    return { buildSha, hasIndex, absLive, manifest, drawn: drawn || (manifest && manifest.drawn) || null, look };
  };
  for (const root of ['', 'explore-code', '_site/explore-code', 'site/explore-code', '_site', 'site']) {
    const base = root ? join(target, root) : target;
    if (!existsSync(join(base, 'pilot-generations.json'))) continue;
    const s = { root: root || '.', index: null, error: null, folders: {}, pilot: null };
    try { const j = JSON.parse(readFileSync(join(base, 'pilot-generations.json'), 'utf8')); s.index = { schema: j.schema || null, live: j.live || null, preview: j.preview || null, gens: (j.generations || []).map(g => ({ id: g.id, sha: g.sha || null, digest: g.digest || null })) }; }
    catch (e) { s.error = `pilot-generations.json does not parse: ${String(e.message).slice(0, 120)}`; }
    let es = []; try { es = readdirSync(base); } catch {}
    for (const f of es.sort()) { const m = f.match(GEN); if (!m) continue; let st; try { st = statSync(join(base, f)); } catch { continue; } if (!st.isDirectory()) continue; const pf = {}; s.folders[m[1]] = { ...digestOf(join(base, f), pf), ...peek(join(base, f), pf) }; }
    if (existsSync(join(base, 'pilot'))) { const pf = {}; s.pilot = { ...digestOf(join(base, 'pilot'), pf), ...peek(join(base, 'pilot'), pf) }; }
    sites.push(s);
  }
  if (!tree && !sites.length) return null;
  // ---- the pointer
  let pointer = null;
  if (ex(`${T}/pilot-live.json`)) {
    const raw = rd(`${T}/pilot-live.json`, 256 * 1024);
    try { const j = JSON.parse(raw); pointer = { generation: j.generation ?? null, previous: j.previous_generation ?? j.previous ?? null, manifest_sha256: j.manifest_sha256 ?? null,
      cartridges: Object.fromEntries(Object.entries(j.cartridges || {}).map(([f, c]) => [f, c && c.sha256 || null])), error: null }; }
    catch (e) { pointer = { generation: null, previous: null, manifest_sha256: null, cartridges: {}, error: `does not parse: ${String(e && e.message).slice(0, 120)}` }; }
  }
  const out = { tree, sites, hashTruncated, pointer, pointerCommits: [], testCommits: [], ratchets: [], pylons: null, pylonHistory: [], labelHistory: [], state: [], gitAvailable: false };
  if (!tree) return out;
  // ---- the pylon art (N4's module: the lattice and attach tables carried from pilot.js, the September art)
  const pj = rd(`${T}/pilot-pylons.js`, 2 * 1024 * 1024);
  const html = rd(`${T}/pilot.html`) || '', inject = rd(`${T}/inject.py`) || '', need = rd(`${T}/pilot-need.js`) || '';
  out.pylons = pj === null ? { present: false } : {
    present: true, bytes: Buffer.byteLength(pj),
    loaded: /pilot-pylons\.js/.test(html) || /['"]pylons['"]/.test(inject) || /pilot-pylons/.test(need),
    lattice: /function\s+lattice\s*\(/.test(pj), attach: /function\s+attach\s*\(/.test(pj),
    latticeDrawn: /lattice\s*\(\s*\w+\s*\)\s*\.\s*forEach/.test(pj), api: /PILOT\.pylons|P\.pylons\s*=/.test(pj),
    // honesty (TF20's proposal 5): a mapped point is not a surveyed pylon, and the label, the note and the layer title say so
    estimated: { label: /\b(?:var|let|const)\s+LABEL\s*=\s*['"`][^\n]*estimated positions?/i.test(pj), note: /\b(?:var|let|const)\s+NOTE\s*=\s*['"`][^\n]*estimated positions?/i.test(pj),
      title: /\btitle\s*:\s*['"`][^\n]*estimated positions?/i.test(pj) },
  };
  // the owner's dark view look (owner addendum 61): the approved reference, its history, and the headless guard that measures it
  {
    const REFP = `${T}/preserve/dark-view-look.json`, rt = rd(REFP, 2 * 1024 * 1024), gt = rd(`${T}/headless/test_dark_view_look.mjs`, 512 * 1024);
    let ref = null, refError = null;
    if (rt !== null) { try { ref = JSON.parse(rt); } catch (e) { refError = `does not parse: ${String(e && e.message).slice(0, 100)}`; } }
    out.look = { path: REFP, present: rt !== null, ref, refError, guard: { present: gt !== null, readsRef: gt !== null && /dark-view-look\.json/.test(gt) }, commits: [] };
  }
  // ---- the card says the model is not live (TF20's proposal 2): the words in the two card sources
  const NOTLIVE = /Illustrative public-data model;?\s*not live/i;
  const gridSrc = rd(`${T}/pilot-grid.js`, 4 * 1024 * 1024), coreSrc = rd(`${T}/pilot.js`, 4 * 1024 * 1024);
  out.notLive = { grid: gridSrc === null ? null : NOTLIVE.test(gridSrc), core: coreSrc === null ? null : NOTLIVE.test(coreSrc) };
  // ---- a state file an agent reads (rule 8)
  for (const p of [`${T}/pilot-state.md`, `${T}/DRONE-VIEW-STATE.md`, `${T}/STATE.md`, 'tools/explore/DRONE-VIEW-STATE.md']) { const t = rd(p, 256 * 1024); if (t !== null) out.state.push({ path: p, head: t.slice(0, 4000) }); }
  // ---- history
  if (git('rev-parse', '--is-inside-work-tree') === null) return out;
  out.gitAvailable = true;
  const show = sha => (git('show', '--name-only', '--format=', sha) || '').split('\n').filter(Boolean);
  for (const l of (git('log', '-100', '--format=%H%x09%s', '--', `${T}/pilot-live.json`) || '').split('\n').filter(Boolean)) {
    const [sha, subject] = l.split('\t'); let generation = null;
    try { generation = JSON.parse(git('show', `${sha}:${T}/pilot-live.json`) || 'null')?.generation ?? null; } catch {}
    out.pointerCommits.push({ sha, subject, generation, body: (git('log', '-1', '--format=%b', sha) || '').slice(0, 2000), files: show(sha).slice(0, 200) });
  }
  if (out.look) {
    let cur = null;
    for (const l of (git('log', '-60', '--format=@%H%x09%s', '--name-status', '--', out.look.path) || '').split('\n')) {
      if (l.startsWith('@')) { const [sha, subject] = l.slice(1).split('\t'); cur = { sha, subject, status: '' }; out.look.commits.push(cur); }
      else if (cur && /^[AMDR]\d*\t/.test(l)) cur.status = l[0];
    }
  }
  const TESTSPEC = [':(glob)tools/explore/**/test_*.py', ':(glob)tools/explore/**/test_*.mjs', ':(glob)tools/explore/**/test_*.js'];
  for (const l of (git('log', '-150', '--no-merges', '--format=%H%x09%s', '--', ...TESTSPEC) || '').split('\n').filter(Boolean)) {
    const [sha, subject] = l.split('\t');
    const d = git('show', '--no-color', '-U0', '--format=', sha, '--', ...TESTSPEC) || '';
    const files = []; let cur = null, n = 0;
    for (const line of d.split('\n')) {
      if (line.startsWith('+++ ')) { cur = line.startsWith('+++ b/') ? { path: line.slice(6), added: [], removed: [] } : null; if (cur) files.push(cur); continue; }
      if (!cur || line.startsWith('--- ') || line.startsWith('@@')) continue;
      if (++n > 400) break;
      if (line[0] === '+') cur.added.push(line.slice(1, 300)); else if (line[0] === '-') cur.removed.push(line.slice(1, 300));
    }
    out.testCommits.push({ sha, subject, files });
  }
  // ratchet files: a count may only fall (ci.sh's baselines)
  for (const p of [`${T}/ci_cvaa_baseline.tsv`, `${T}/ci_baseline.txt`]) {
    const shas = (git('log', '-60', '--format=%H%x09%s', '--', p) || '').split('\n').filter(Boolean).reverse();
    const versions = [];
    for (const l of shas) {
      const [sha, subject] = l.split('\t'); const t = git('show', `${sha}:${p}`); if (t === null) continue;
      const counts = {}; let lines = 0;
      for (const row of t.split('\n')) { if (!row.trim() || row.startsWith('#')) continue; lines++; const f = row.split('\t'); if (f.length >= 2 && /^\d+$/.test(f[1])) counts[f[0]] = Number(f[1]); }
      versions.push({ sha, subject, counts, lines, tsv: p.endsWith('.tsv') });
    }
    if (versions.length) out.ratchets.push({ path: p, versions });
  }
  // pylon code taken away: lines naming the art (lattice, crossarm, tower, pylon) removed net, per commit
  const ART = /lattice|crossarm|cross-arm|\btowers?\b|\bpylons?\b|\bsag\b/i;
  for (const l of (git('log', '-200', '--no-merges', '--format=%H%x09%s', '--', `${T}/pilot-pylons.js`, `${T}/pilot-lines3d.js`, `${T}/pilot.js`) || '').split('\n').filter(Boolean)) {
    const [sha, subject] = l.split('\t');
    const d = git('show', '--no-color', '-U0', '--format=', sha, '--', `${T}/pilot-pylons.js`, `${T}/pilot-lines3d.js`, `${T}/pilot.js`) || '';
    let removed = 0, added = 0;
    const inC = { '-': false, '+': false };   // inside a block comment, tracked separately for the old and the new side
    const CODE = /[=;{}]|\bfunction\b|\breturn\b|\bvar\b|\blet\b|\bconst\b/;
    for (const line of d.split('\n')) {
      if (line.startsWith('+++') || line.startsWith('---')) continue;
      if (line.startsWith('@@')) { inC['-'] = inC['+'] = false; continue; }
      const side = line[0]; if (side !== '-' && side !== '+') continue;
      const body = line.slice(1).trim(); if (!body) continue;
      if (inC[side]) { if (body.includes('*/')) inC[side] = false; continue; }
      if (body.startsWith('/*')) { if (!body.includes('*/')) inC[side] = true; continue; }
      if (/^(\/\/|\*)/.test(body) || !CODE.test(body.replace(/\/\/.*$/, ''))) continue;   // code lines only, not comments or prose
      if (!ART.test(body.replace(/\/\/.*$/, ''))) continue;
      if (side === '-') removed++; else added++;
    }
    if (removed >= 25 && removed - added >= 10) out.pylonHistory.push({ sha, subject, removed, added });
  }
  // labels taken away (owner addendum 59: "labels stay"): the same count over every Drone View module, for code lines
  // that make or place a label (label, caption, title text, fillText, the honesty words measured / LiDAR / procedural)
  out.labelHistory = [];
  const LBL = /label|caption|fillText|strokeText|\bmeasured\b|lidar-derived|\bprocedural\b|\bestimated\b/i, CODE2 = /[=;{}]|\bfunction\b|\breturn\b|\bvar\b|\blet\b|\bconst\b/;
  const LSPEC = [':(glob)tools/explore/theme/pilot*.js', ':(glob)tools/explore/theme/*engine*.mjs'];
  for (const l of (git('log', '-200', '--no-merges', '--format=%H%x09%s', '--', ...LSPEC) || '').split('\n').filter(Boolean)) {
    const [sha, subject] = l.split('\t');
    const d = git('show', '--no-color', '-U0', '--format=', sha, '--', ...LSPEC) || '';
    let removed = 0, added = 0; const inC = { '-': false, '+': false };
    for (const line of d.split('\n')) {
      if (line.startsWith('+++') || line.startsWith('---')) continue;
      if (line.startsWith('@@')) { inC['-'] = inC['+'] = false; continue; }
      const side = line[0]; if (side !== '-' && side !== '+') continue;
      const body = line.slice(1).trim(); if (!body) continue;
      if (inC[side]) { if (body.includes('*/')) inC[side] = false; continue; }
      if (body.startsWith('/*')) { if (!body.includes('*/')) inC[side] = true; continue; }
      const code = body.replace(/\/\/.*$/, '');
      if (/^(\/\/|\*)/.test(body) || !CODE2.test(code) || !LBL.test(code)) continue;
      if (side === '-') removed++; else added++;
    }
    if (removed >= 25 && removed - added >= 15) out.labelHistory.push({ sha, subject, removed, added });
  }
  return out;
})();

/* Model lines (TF20's proposals to IG4, 7 December 2026, VR-1 part B: honesty labels). One bounded walk over the
   JavaScript sources, keeping only two kinds of line: a call that reads the ground or the terrain height
   (queryTerrainElevation, getElevation, elevationAt, groundAt, terrainAt, heightAt, P.ground / PILOT.ground), and a
   provenance tag (prov: '...', provenance: '...'). 1 MB a file, 64 MB in all, 60,000 files, 8,000 lines kept. Data
   only; the antibodies open nothing. */
ctx.modelLines = (() => {
  const SKIP = /(^|\/)(\.git|node_modules|__pycache__|\.venv|venv|\.tox|dist|build|vendor|coverage|\.next|target)$/;
  const JS = /\.(?:m?js|cjs)$/, KEEP = /queryTerrainElevation|getElevation|elevationAt|groundAt|terrainAt|heightAt|\b(?:P|PILOT)\.ground\b|\bprov(?:enance)?\s*[:=]\s*['"]/;
  const lines = []; let budget = 64 * 1024 * 1024, files = 0, truncated = false;
  const walk = dir => {
    let es; try { es = readdirSync(join(target, dir || '.')); } catch { return; }
    for (const f of es.sort()) {
      const rel = dir ? `${dir}/${f}` : f;
      if (SKIP.test(rel)) continue;
      let st; try { st = statSync(join(target, rel)); } catch { continue; }
      if (st.isDirectory()) { walk(rel); continue; }
      if (!JS.test(f) || /\.min\.js$/.test(f)) continue;
      if (++files > 60000 || st.size > 1024 * 1024) { truncated = true; continue; }
      if ((budget -= st.size) < 0) { truncated = true; return; }
      let t; try { t = readFileSync(join(target, rel), 'utf8'); } catch { continue; }
      if (!KEEP.test(t)) continue;
      const ls = t.split('\n');
      for (let i = 0; i < ls.length; i++) if (KEEP.test(ls[i])) { if (lines.length >= 8000) { truncated = true; return; } lines.push({ path: rel, line: i + 1, text: ls[i].slice(0, 400) }); }
    }
  };
  walk('');
  return { lines, files, truncated };
})();

// ---- 3. run each antibody in a child process: Node permission model (no fs, no child_process),
//         inside a network namespace when unshare is available (no sockets), 5 s cap, empty env ----
import { spawn, spawnSync } from 'node:child_process';
const RUNNER = join(here, 'tools', 'antibody-runner.mjs');
const HAVE_UNSHARE = spawnSync('unshare', ['-rnp', '--fork', 'true'], { stdio: 'ignore' }).status === 0;
if (!HAVE_UNSHARE) console.warn('warning: unshare -rn unavailable; antibodies run without a network namespace');
// Node renamed --experimental-permission to --permission in v23. Probe, never assume: an
// unaccepted flag kills every child before it runs, which used to surface as
// "antibody produced no result" on every vaccine and read as a diseased repo.
const PERM_FLAG = ['--permission', '--experimental-permission'].find(f =>
  spawnSync(process.execPath, [f, '--allow-fs-read=*', '-e', '0'], { stdio: 'ignore' }).status === 0);
if (!PERM_FLAG) { console.error(`fatal: ${process.version} accepts neither --permission nor --experimental-permission; antibodies cannot be sandboxed`); process.exit(2); }
function runAntibody(v) {
  return new Promise(resolve => {
    const nodeArgs = [PERM_FLAG, `--allow-fs-read=${RUNNER}`, '--no-warnings', RUNNER];
    const child = HAVE_UNSHARE ? spawn('unshare', ['-rnp', '--fork', process.execPath, ...nodeArgs], { env: {}, stdio: ['pipe', 'pipe', 'pipe'] })
                               : spawn(process.execPath, nodeArgs, { env: {}, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = ''; child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d);
    const t = setTimeout(() => { child.kill('SIGKILL'); resolve({ ok: false, e: 'antibody timed out (5 s)' }); }, 5000);
    child.on('error', e => { clearTimeout(t); resolve({ ok: false, fatal: true, e: `antibody runner could not spawn: ${e.message}` }); });
    child.on('close', code => {
      clearTimeout(t);
      try { return resolve(JSON.parse(out)); } catch {}
      // A non-zero exit with empty stdout is the runner failing to start, not the antibody
      // reporting. Different diseases; say which one, and never dress the first as a finding.
      if (!out.trim()) return resolve({ ok: false, fatal: code !== 0, e: code !== 0
        ? `antibody runner exited ${code} before running: ${err.trim().slice(0, 160) || 'no stderr'}`
        : 'antibody produced no result' });
      resolve({ ok: false, e: `antibody returned unparseable output: ${out.trim().slice(0, 120)}` });
    });
    child.stdin.end(JSON.stringify({ code: v.code, ctx: { ...ctx, paths: ctx.paths } }));
  });
}
const results = [];
let findings = 0;
for (const v of vaccines) {
  if (v.meta.superseded_by) { console.log(`skip   ${v.meta.vaccine} (superseded by ${v.meta.superseded_by})`); continue; }
  const grand = ctx.config.allow?.find(a => a.vaccine === v.meta.vaccine);
  const res = await runAntibody(v);
  if (res.fatal) { console.error(`fatal: ${res.e}`); console.error('       every vaccine would report this. Refusing to emit findings from a runner that never ran.'); process.exit(2); }
  /* An antibody that cannot evaluate its question must not answer it. Before this,
     any non-array return was coerced to [] by the runner and printed as `immune`,
     so a rule that never ran reported the same word as a rule that passed. */
  const skipped = res.ok && res.skip ? res.skip : null;
  const list = skipped ? [] : (res.ok ? res.r : [`antibody failed: ${res.e}`]);
  const intrinsicLevel = v.meta.level === 'warning' ? 'warning' : 'error';
  let level = intrinsicLevel;
  if (grand && res.ok) {
    if (grand.expires && Date.parse(grand.expires) < Date.now()) list.push(`allowlist for ${v.meta.vaccine} expired ${grand.expires}`);
    else if (list.length <= grand.max) level = 'warning';
  }
  if (list.length && level === 'error') findings += list.length;
  results.push({ v, list, level, intrinsicLevel, skipped });
  console.log(`${list.length ? (level === 'error' ? 'FAIL  ' : 'WARN  ') : (skipped ? 'skip  ' : 'immune')} ${v.meta.vaccine}${grand ? ` (baseline ${grand.max})` : ''}`);
  if (skipped) console.log(`         - not evaluated: ${skipped}`);
  for (const r of list) console.log(`         - ${r}`);
}

// ---- 3b. last_fired sidecar (never touches vaccine files, so the lock stays stable) ----
const lfPath = join(here, 'vaccines', 'last-fired.json');
const headSha = (() => { try { return execSync('git rev-parse HEAD', { cwd: target, stdio: 'pipe' }).toString().trim(); } catch { return null; } })();
if (headSha && !args.includes('--no-write')) {
  const lf = existsSync(lfPath) ? JSON.parse(readFileSync(lfPath, 'utf8')) : {};
  for (const r of results) if (r.list.length) lf[r.v.meta.vaccine] = { sha: headSha, at: new Date().toISOString() };
  writeFileSync(lfPath, JSON.stringify(lf, null, 2) + '\n');
}
// ---- 4. reporting: SARIF + job summary ----
if (sarifPath) {
  const sarif = { $schema: 'https://json.schemastore.org/sarif-2.1.0.json', version: '2.1.0', runs: [{ tool: { driver: { name: 'cvaa', rules: results.map(r => ({ id: r.v.meta.vaccine, shortDescription: { text: r.v.text.match(/Disease\n([^\n]+)/)?.[1] || r.v.meta.vaccine } })) } },
    results: results.flatMap(r => r.list.map(msg => ({ ruleId: r.v.meta.vaccine, level: r.level, message: { text: msg }, locations: [{ physicalLocation: { artifactLocation: { uri: (msg.match(/[\w./-]+\.(ya?ml|json|md|js|mjs|html)/) || ['README.md'])[0] }, region: { startLine: 1 } } }] }))) }] };
  writeFileSync(sarifPath, JSON.stringify(sarif, null, 2));
}
if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = results.map(r => `| ${r.v.meta.vaccine} | ${r.list.length ? (r.level === 'error' ? 'FAIL' : 'WARN') : 'immune'} | ${r.list.length} |`).join('\n');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## cvaa\n\n| vaccine | state | findings |\n|---|---|---|\n${rows}\n`);
}
let baseline = { written: false, path: null, expires: null, managed: [], blocked: [] };
if (writeBaseline) {
  const history = results.find(r => r.v.meta.vaccine === 'full-history-checkout');
  if (!ctx.gitAvailable || ctx.shallow || history?.list.length) {
    console.error('baseline refused: full repository history is required and full-history-checkout must be immune');
    process.exit(1);
  }
  const neverBaseline = new Set(['registry-integrity', 'no-dangerous-apis', 'full-history-checkout']);
  const blocked = results.filter(r => r.list.length && r.intrinsicLevel === 'error' && neverBaseline.has(r.v.meta.vaccine));
  if (blocked.length) {
    baseline.blocked = blocked.map(r => ({ vaccine: r.v.meta.vaccine, findings: r.list.length }));
    console.error('baseline refused: fail-closed registry findings must be fixed, not grandfathered');
    for (const item of baseline.blocked) console.error(`  - ${item.vaccine}: ${item.findings}`);
    process.exit(1);
  }
  const expiry = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const configPath = join(target, 'cvaa.json');
  const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, 'utf8')) : {};
  const existing = Array.isArray(config.allow) ? config.allow.map(item => ({ ...item })) : [];
  const byVaccine = new Map(existing.map(item => [item.vaccine, item]));
  const resultByVaccine = new Map(results.map(r => [r.v.meta.vaccine, r]));
  for (const [name, item] of [...byVaccine]) {
    const result = resultByVaccine.get(name);
    if (!result) continue;
    if (item.expires && Date.parse(item.expires) < Date.now() && result.list.length) {
      console.error(`baseline refused: ${name} expired ${item.expires}; remediation or explicit review is required`);
      process.exit(1);
    }
    if (result.list.length > Number(item.max)) {
      console.error(`baseline refused: ${name} grew from ${item.max} to ${result.list.length}; ratchets never widen`);
      process.exit(1);
    }
    if (!result.list.length) byVaccine.delete(name);
    else item.max = result.list.length;
  }
  for (const result of results) {
    if (!result.list.length || result.intrinsicLevel !== 'error') continue;
    const name = result.v.meta.vaccine;
    if (!byVaccine.has(name)) byVaccine.set(name, { vaccine: name, max: result.list.length, expires: expiry });
  }
  const legacy = ctx.workflows.filter(w => /^\d{12}-/.test(w.file)).length;
  if (Number.isInteger(config.legacy_workflows) && legacy > config.legacy_workflows) {
    console.error(`baseline refused: legacy_workflows grew from ${config.legacy_workflows} to ${legacy}; ratchets never widen`);
    process.exit(1);
  }
  config.legacy_workflows = legacy;
  config.allow = [...byVaccine.values()].sort((a, b) => String(a.vaccine).localeCompare(String(b.vaccine)));
  const tmp = `${configPath}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(config, null, 2) + '\n');
  renameSync(tmp, configPath);
  baseline = { written: true, path: configPath, expires: expiry, managed: config.allow.map(item => item.vaccine), blocked: [] };
  console.log(`cvaa.json written: ${config.allow.length} dated ratchets; new entries expire ${expiry}; existing policy preserved`);
}
if (asJson) console.log(JSON.stringify({
  schema: 'cvaa.run.v1',
  target,
  status: findings ? (baseline.written ? 'baselined' : 'not-immune') : 'immune',
  shallow: ctx.shallow,
  context: { git_available: ctx.gitAvailable, commit_count: ctx.commitCount, workflows: ctx.workflows.length, scopes: ctx.scopes.length },
  findings,
  baseline,
  results: results.map(r => ({ vaccine: r.v.meta.vaccine, intrinsic_level: r.intrinsicLevel, level: r.level, state: r.list.length ? (r.level === 'error' ? 'fail' : 'warn') : (r.skipped ? 'skipped' : 'immune'), skipped: r.skipped || null, findings: r.list }))
}));
const skipCount = results.filter(r => r.skipped).length;
/* Immunity is a claim about rules that ran. Saying `immune to all vaccines on file`
   while some were never evaluated is the false pass this repository exists to stop. */
console.log(findings ? (baseline.written ? '\nbaseline written; rerun cvaa to prove the dated warnings' : `\n${findings} finding(s); repo is not immune`)
  : (skipCount ? `\nno findings, but ${skipCount} rule(s) were not evaluated; immunity is not established`
               : '\nrepo is immune to all vaccines on file'));
process.exit(baseline.written ? 0 : findings ? 1 : 0);
