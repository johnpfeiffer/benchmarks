# Dashboard updates

Use [raw types](../../../../app/src/models/types.ts) and
[parsers](../../../../app/src/models/parse.ts). Match the exact release and
provider (INV-001). Keep older locally useful models available for retesting
even when AA drops their current Intelligence score. Removal requires a
maintainer curation decision.

## Choose the destination

- [hardware.json](../../../../app/src/data/hardware.json) requires a verified
  Unsloth artifact for the exact open-weight variant. Use the original model
  provider and the actual Unsloth repository URL. Open the URL and verify its
  files because the parser accepts any nonempty string. Map only `UD-IQ1_M`,
  `UD-Q2_K_XL` and `UD-Q4_K_XL` to their respective fields, whether flat or in
  directories. Round GB to at most two decimals. Use `null` for an unpublished
  quant.
- For a published non-UD Unsloth artifact, use `other_format` and
  `other_size_gb`, leave all three UD fields `null`, and link the actual
  repository. Never put its size in a UD quant column. Sum `.safetensors`
  weight shards, excluding the JSON index, and divide by 1e9. Inspect parameter
  dtypes before naming the format: BF16 metadata can coexist with quantized
  tensors, so do not call the whole checkpoint BF16 unless that is its format.
  For example, `unsloth/Kimi-K3.1-Pro` has 96 mixed U8/BF16 safetensors shards
  totaling 1561.29 SI GB, represented as `other_format: "Safetensors (8-bit/BF16)"`;
  it is not a UD GGUF row.
- Defer incomplete evidence and skip insertion if no supported artifact is
  confirmed. Store total parameters in B/T form and keep active counts in
  research notes.
  ```json
  {"model":"Qwen4 35B A3B","provider":"Alibaba","total_params":"35B","iq1_m_gb":22.35,"q2_k_xl_gb":27.68,"q4_k_xl_gb":36.24,"url":"https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF"}
  ```
- Other publishers' useful conversions (including NVFP4), serving recipes and
  local engines belong in `hardwareResources` in
  [App.tsx](../../../../app/src/App.tsx) under Beyond Unsloth. Non-UD Unsloth
  artifacts use the table's `other_*` fields; releases from other publishers
  stay under Beyond Unsloth. Dedupe links and link engines directly to their
  repositories. Include a measured weight-shard size in the resource label when
  useful. A resource alone needs no table or Progress row.

## AA Progress and verification

For each table model check the full [Progress evaluation](https://artificialanalysis.ai/evaluations/artificial-analysis-progress-index)
by slug, name and release date. Use the published Progress score, independent
of the current Intelligence score. The [calibrated scale](https://artificialanalysis.ai/methodology/progress-index)
supports comparisons across versions. Never rescale it or copy it into `ai.json`.
Keep [progress.json](../../../../app/src/data/progress.json) unique, positive
and descending with one row per matched model when published.

```json
{"model":"Qwen4 35B A3B","provider":"Alibaba","progress":299.7}
```

If genuinely unpublished, omit the row, document the dated gap in
`KNOWN_MISSING_PROGRESS` in [data.test.ts](../../../../app/src/models/__tests__/data.test.ts)
and remove that exception when filled. An inaccessible page cannot justify
deleting a score or adding an exception.

Before editing, derive expected cells from the sources. Verify the rendered
row against those expectations. [Matching](../../../../app/src/models/merge.ts)
strips parentheticals and preview, then permits a unique size-only suffix
difference. Hyphens and spaces can break a join. Check each score independently.
Expect `*` for genuinely missing values.

Follow the immutable kernel and red/green TDD for changed behavior. Check data
invariants and UI acceptance coverage in the same change. From `app/` run
`npm test` and `npm run build`. Update architecture for structural changes.
For a requested PR, branch from current main, use a short lowercase commit
prefix, push and target main. List sources per row, shard totals, gaps,
exclusions and verified outcomes. Use configured identity and actual attribution.
