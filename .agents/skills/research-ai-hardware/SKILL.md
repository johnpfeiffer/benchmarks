---
name: research-ai-hardware
description: Research GPUs, accelerators, release dates, variants, memory capacity, bandwidth and dense compute, or price local AI machines including Apple Silicon and unified memory configurations. Use for gpu.json and machines.json. Route weight downloads and quant sizes to research-open-weight-models.
---

# Research AI hardware

Help buyers compare the exact device or machine they can obtain. Identify
the variant first, verify comparable specifications, then price that specific
configuration. For research only, return evidence without editing files.

Use [research-open-weight-models](../research-open-weight-models/SKILL.md)
for model files, including `hardware.json`. For a fit question combine those
file sizes with device capacity and account for runtime, context and OS
overhead before claiming a model fits.

## GPUs and accelerators

Use [gpu.json](../../../app/src/data/gpu.json) for individual parts.

```json
{"model":"H100 (SXM)","date":"2022-10","memory":"80 GB","memory_type":"HBM3","memory_bandwidth_gbs":3355,"fp16_tflops":990}
```

- Verify the marketing name and release date (YYYY or YYYY-MM). Distinguish
  announcement from availability. Split SXM and PCIe, workstation and Server
  Edition, and other variants when specs differ. Memory may be a range
  such as `40-80 GB` for a shared specification.
- Prefer vendor datasheets, product pages and newsroom releases. Cross-check
  bandwidth (GB/s) and compute against a second source such as TechPowerUp,
  ThunderCompute, architecture references or Inferbase. Explain conflicts.
- Use dense FP16/BF16 tensor TFLOPS. Check precision and sparsity footnotes.
  Sparse throughput can be double dense. Never infer a factor without evidence
  or substitute FP8, FP4 or TOPS. Leave unknown memory, type, bandwidth or
  compute `null`. Defer rows missing a name or release date.
- Append and dedupe GPU sources in [App.tsx](../../../app/src/App.tsx)
  after the two footer credits. `gpuSources` derives from `sources.slice(2)`.

## Local AI machines

Use [machines.json](../../../app/src/data/machines.json) for complete systems
someone would buy for local inference. Skip datacenter-only rigs.

```json
{"machine":"NVIDIA DGX Spark","chip":"NVIDIA GB10 Grace Blackwell","vram_gb":128,"memory_bandwidth_gbs":273,"price_usd":4699,"url":"https://www.nvidia.com/en-us/products/workstations/dgx-spark/"}
```

- Name the exact machine, chip, year where available and configuration.
  Distinguish tiers by memory, bandwidth or price. Keep names unique and
  order by descending `vram_gb`. Include Apple Silicon unified memory once.
  Shared capacity also serves the OS and applications.
- Require the chip, GPU-accessible capacity in GB and a source URL.
  Cross-check the vendor bandwidth with a second source. Use the USD list
  price for the selected memory tier. A starting price for a smaller Mac
  cannot substantiate the upgraded configuration. Use `null` for unpublished
  bandwidth or price.
- Link the priced configuration directly. Prefer vendor specifications and
  independent configuration pricing coverage. Dedupe all sources in
  `machineSources` in App.tsx.

## Verify updates

Check [raw types](../../../app/src/models/types.ts) and
[parsers](../../../app/src/models/parse.ts). Compare rendered values and links
with the original sources. The parser accepts a nonempty date even if its
format is wrong and cannot distinguish sparse from dense.

Follow the immutable kernel and red/green TDD for changed behavior. Check
data invariants and UI acceptance coverage in the same change. From `app/`
run `npm test` and `npm run build`. Update architecture for structural changes.
For a requested PR, branch from current main, use a short lowercase commit
prefix, push and target main. Use configured identity and actual attribution.
Cite each row's sources, variant, dense compute evidence or priced tier,
conflicts, unknowns and excluded candidates.
