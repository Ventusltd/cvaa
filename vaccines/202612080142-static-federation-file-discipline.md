---
vaccine: static-federation-file-discipline
generation: "202612080142"
dose: every-commit
---
Disease
A public-good federated data product silently acquires a mandatory backend, oversized runtime Parquet, mutable locators, or assumes repository sharding grants unlimited free hosting.

Symptom
A file reaches the strict Git ceiling, a browser must load national data or call a dedicated runtime service, or publication is claimed without measured budgets, provider permission and readback.

Antibody
```js
export default ({controlContracts = [], paths = [], federationFiles = null}) => {
  const name = 'static-federation.json';
  const entries = controlContracts.filter(c => c && c.file === name);
  const scoped = paths.includes('config/national-roads-federation-plan.json') || entries.length > 0;
  if (!scoped) return {skip:'no opted-in static federation or national roads plan'};
  if (entries.length !== 1 || entries[0].error) return ['INCOMPLETE: exactly one valid static federation contract required'];
  const d = entries[0].document;
  if (!d || d.schema !== 'cvaa.static-federation.v1') return ['INCOMPLETE: unsupported static federation contract'];
  const out = [];
  const hash = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
  const integer = x => Number.isSafeInteger(x) && x > 0;
  if (d.public_good !== true || d.runtime_compute !== 'browser-local' || d.dedicated_runtime_server !== false ||
      d.mandatory_api_key !== false || d.national_browser_download !== false ||
      d.runtime_estate_crawl !== false || d.static_immutable_delivery !== true)
    out.push('D1: public-good runtime must be browser-local, static and geographically selective');
  if (d.no_quota_evasion !== true || d.new_repositories !== false || d.provider_limits_confirmed_before_publication !== true ||
      d.independent_parquet_files !== true)
    out.push('D2: no quota evasion, new repositories or arbitrary byte fragments');
  if (d.exclusive_git_file_ceiling_bytes !== 90000000 || !integer(d.preferred_runtime_file_bytes) ||
      d.preferred_runtime_file_bytes > 5000000 || !integer(d.cdn_file_ceiling_bytes) ||
      d.cdn_file_ceiling_bytes > 20000000 || !integer(d.cdn_package_ceiling_bytes) ||
      d.cdn_package_ceiling_bytes > 50000000)
    out.push('D3: strict <90 MB, preferred <=5 MB, provisional CDN <=20 MB/file and <=50 MB/package');
  if (!federationFiles || federationFiles.complete !== true || !Array.isArray(federationFiles.files))
    out.push('INCOMPLETE: local Parquet size snapshot unavailable');
  else for (const f of federationFiles.files) {
    if (!f || typeof f.path !== 'string' || !integer(f.bytes) || f.bytes >= 90000000 || f.regular !== true)
      out.push('D4: invalid or oversized local Parquet: ' + (f && f.path));
  }
  if (!['candidate','published'].includes(d.status)) out.push('D5: unknown publication state');
  if (d.status === 'candidate' && d.publication_enabled !== false)
    out.push('D5: candidate must not enable publication');
  if (d.status === 'published' && (d.publication_enabled !== true || !hash(d.measured_inventory_sha256) ||
      !hash(d.approved_capacity_receipt_sha256) || !hash(d.delivery_readback_sha256) ||
      !hash(d.browser_readback_sha256) || !hash(d.catalogue_sha256)))
    out.push('D5: publication requires independent inventory, capacity, delivery, browser and catalogue evidence pins');
  return out;
};
```

Dose
Opt in with .cvaa/contracts/static-federation.json; the existing national-roads federation plan automatically triggers scope. The registry snapshots local Parquet metadata without loading contents; remote inventory, actual provider approval, coverage and runtime traces must be validated by the owning engineering workflows. The 5 MB target is preferred, not an absolute cap; this vaccine checks the declaration and local strict ceiling, not an exhaustive remote file inventory. The conservative 50 MB CDN package figure is a provisional ceiling, not approved capacity. Zero dedicated server dependency means no mandatory custom runtime backend, not that static hosting or the network ceases to exist. Build-time CI is permitted. Do not use this rule to claim nationwide navigation or immunity without scope.

Provenance
CC-001 Course of Time, 8 December 2026; Neural Link issue 135; federation PR5 capacity audit, PR7 delivery and PR8 promotion. Existing repositories and provider rules are preserved. No claim without a key.
