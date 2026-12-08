import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const text=readFileSync(new URL('../vaccines/202612080142-static-federation-file-discipline.md',import.meta.url),'utf8');
const code=text.split('\x60\x60\x60js')[1].split('\x60\x60\x60')[0];
const {default:antibody}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const good=()=>({schema:'cvaa.static-federation.v1',public_good:true,runtime_compute:'browser-local',dedicated_runtime_server:false,mandatory_api_key:false,national_browser_download:false,runtime_estate_crawl:false,static_immutable_delivery:true,no_quota_evasion:true,new_repositories:false,provider_limits_confirmed_before_publication:true,independent_parquet_files:true,exclusive_git_file_ceiling_bytes:90000000,preferred_runtime_file_bytes:5000000,cdn_file_ceiling_bytes:20000000,cdn_package_ceiling_bytes:50000000,status:'candidate',publication_enabled:false});
const run=(document,files=[{path:'data/a.parquet',bytes:89999999,regular:true}])=>antibody({controlContracts:[{file:'static-federation.json',document}],federationFiles:{complete:true,files}});
test('candidate, strict upper boundary minus one',()=>assert.deepEqual(run(good()),[]));
test('unscoped is explicit skip',()=>assert.ok(antibody({}).skip));
test('national plan cannot omit contract',()=>assert.ok(antibody({paths:['config/national-roads-federation-plan.json']}).length));
for(const [name,mutate] of [
 ['mandatory backend',d=>d.dedicated_runtime_server=true],['mandatory key',d=>d.mandatory_api_key=true],['national download',d=>d.national_browser_download=true],['runtime crawl',d=>d.runtime_estate_crawl=true],['mutable hosting',d=>d.static_immutable_delivery=false],['quota evasion',d=>d.no_quota_evasion=false],['new repository',d=>d.new_repositories=true],['byte fragments',d=>d.independent_parquet_files=false],['ceiling widened',d=>d.exclusive_git_file_ceiling_bytes=90000001],['preferred size widened',d=>d.preferred_runtime_file_bytes=5000001],['CDN file widened',d=>d.cdn_file_ceiling_bytes=20000001],['CDN package widened',d=>d.cdn_package_ceiling_bytes=150000000],['premature promotion',d=>d.publication_enabled=true],['unproved publication',d=>{d.status='published';d.publication_enabled=true}]
])test(name,()=>{const d=good();mutate(d);assert.ok(run(d).length)});
test('exact 90MB is forbidden',()=>assert.ok(run(good(),[{path:'data/a.parquet',bytes:90000000,regular:true}]).length));
test('symlink is forbidden',()=>assert.ok(run(good(),[{path:'data/a.parquet',bytes:100,regular:false}]).length));
test('incomplete snapshot is refused',()=>assert.ok(antibody({controlContracts:[{file:'static-federation.json',document:good()}],federationFiles:{complete:false,files:[]}}).length));
test('published declaration needs all pins',()=>{const d=good();d.status='published';d.publication_enabled=true;for(const k of ['measured_inventory_sha256','approved_capacity_receipt_sha256','delivery_readback_sha256','browser_readback_sha256','catalogue_sha256'])d[k]='a'.repeat(64);assert.deepEqual(run(d),[])});
