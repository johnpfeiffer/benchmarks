---
name: research-ai-hardware
description: Research and update AI hardware data on the dashboard (app/src/data/hardware.json open-weight model quant sizes, app/src/data/gpu.json GPU specs, app/src/data/machines.json local machine vendors and price points). Use when asked to add or refresh a model's Unsloth GGUF dynamic quant sizes (UD-IQ1_M, UD-Q2_K_XL, UD-Q4_K_XL), add a GPU or fix GPU specs (variants, memory, bandwidth, dense FP16 TFLOPS), add a local AI machine or fix its VRAM/bandwidth/vendor price, or vet and dedupe hardware data sources.
---

# Research AI Hardware

Two datasets cover hardware: `app/src/data/hardware.json` (estimated disk
sizes for running open-weight models locally, the "HuggingFace Estimated
Hardware" chart) and `app/src/data/gpu.json` (the GPU specifications
table).

## Why this table exists: open weights are durable, and that is how you see progress

Open-weight models have a special property: as long as someone shares the
files, the model remains usable and **re-testable against updated
benchmarks** — forever. A closed API model gets deprecated and becomes
unmeasurable; Artificial Analysis stops publishing current-version
aggregates for it and its intelligence score is frozen in history. An
open-weight model can always be run again, by anyone, on the next
evaluation suite.

That makes this Open Weight (estimated hardware) table one of the only
ways to **tangibly see progress** over time: the same downloadable
artifacts, tracked across eras on AA's IRT-linked Progress scale. The
Intelligence ledger (`ai.json`) mirrors AA's current measurements, so
models naturally drop out of it; the hardware table plus the Progress
column is the durable, calibrated record of how open models have
actually advanced.

Operational consequences:

- Keep older open-weight rows even after AA stops measuring them under
  the newest index version. `Intelligence: *` is honest and fine — the
  Progress column carries their calibrated, cross-version score.
- Row removal is a curation decision about local usefulness (maintainer's
  bar: worth running locally; giant models needing giant hardware are a
  contradiction), never a consequence of AA dropping the model.
- The UD-quant sizes are part of the point: they show yesterday's
  frontier running on today's desk, which is what progress looks like
  when you can hold the files.
## hardware.json — Unsloth artifact sizes

Row shape: `{ "model", "provider", "total_params", "iq1_m_gb",
"q2_k_xl_gb", "q4_k_xl_gb", "other_format"?, "other_size_gb"?,
"url" }`. The optional `other_*` fields describe a published non-UD
Unsloth artifact; never put its size in a UD quant column.

- Source of truth: the actual Unsloth repos on Hugging Face. GGUF repos
  (`https://huggingface.co/unsloth/<Model>-GGUF`) back the UD columns;
  non-GGUF repos back the optional `other_*` fields. The org root
  `https://huggingface.co/unsloth` is the section's credited source.
- The three quant columns are the GGUF file sizes in GB for Unsloth's
  dynamic quants: `UD-IQ1_M`, `UD-Q2_K_XL`, `UD-Q4_K_XL`. Read
  them from the repo's file list (per-quant directories or flat
  `<model>-<quant>.gguf` files; sum the shards); the UI calls them
  "estimated sizes".
  Use SI GB with 1–2 decimals, matching existing rows (78.8, 861, 9.83).
- `null` means that quant is not published for the model — legitimate and
  common; never invent a size.
- `total_params` is a human string (`"264B"`, `"2.8T"`); `provider` and
  `url` are required (INV-001, missing `url` breaks the chart's HF link).
- Only open-weight models belong here; Unsloth publishes GGUFs for open
  weights. Rows track a specific variant (e.g. `GLM-5.2 (max)`).

- `total_params` provenance: AA often leaves `parametersBillions` null.
  Preferred source is the base model's HF repo — fetch the Unsloth repo's
  API JSON (`https://huggingface.co/api/models/unsloth/<Repo>`), follow
  `cardData.base_model`, and use the base repo's `safetensors.total`
  (exact parameter count; round to the repo's B/T string style).
- Repo discovery: `https://huggingface.co/api/models?author=unsloth&search=GGUF&limit=1000`
  enumerates all GGUF repos (395 as of 2026-11-22; the default page size
  truncates). A 401 from the model API means the repo does not exist
  (or is private) — calibrate against a known-good repo before concluding.
  Absence of a GGUF repo does not exclude a model when Unsloth publishes
  another usable artifact. Use `other_format` and `other_size_gb` for that
  artifact, leave all three UD columns null, and link the actual Unsloth repo.
- Quant shard sums: `https://huggingface.co/api/models/unsloth/<Repo>/tree/main?recursive=true&expand=false`
  lists every file with sizes; sum all `.gguf` shards whose path contains
  the quant tag (UD-IQ1_M, UD-Q2_K_XL, UD-Q4_K_XL). For a non-GGUF artifact,
  sum its `.safetensors` weight shards (exclude the JSON index) and divide
  by 1e9. Inspect the API's parameter dtypes before naming the format: BF16
  metadata can coexist with quantized tensors, so do not call the whole
  checkpoint BF16 unless that is actually its format.
- Kimi K3.1 Pro example (verified 2026-12-19): `unsloth/Kimi-K3.1-Pro` has
  96 mixed U8/BF16 safetensors shards totaling 1561.29 SI GB, represented
  as `other_format: "Safetensors (8-bit/BF16)"`; it is not a UD GGUF row.

## Beyond-Unsloth resources

Quant releases and serving recipes that do not fit the UD-quant columns
(e.g. NVIDIA NVFP4 releases, vLLM recipes) live in `hardwareResources` in
`App.tsx`, rendered as links under the hardware table with a "Beyond
Unsloth" caption. Add links as they appear (maintainer is expanding this
area beyond Unsloth; good-enough coverage beats waiting for perfect).
First entries (2026-11-27): nvidia/Kimi-K3.1-Pro-NVFP4, vLLM recipes for
Kimi K3.1 Pro and Inkling 2 Small. Local engines that load Unsloth GGUFs
also qualify (2026-12-07: Inco Splash, Apple-silicon engine loading
upstream Unsloth GGUF + MLX) — link the engine repo, not a model page.
The table itself stays Unsloth-only, and its UD columns stay UD-only.
Non-UD Unsloth artifacts use the `other_*` columns; releases from other
publishers stay under Beyond Unsloth. Include a measured weight-shard size
in the resource label when useful (NVIDIA Kimi K3.1 Pro NVFP4: 1605.13 GB).

## progress.json — AA Progress Index (cross-version scale)

Row shape: `{ "model", "provider", "progress" }`, ordered descending.
Attached to hardware rows by `mergeHardwareProgress`; renders as the
hardware table's "AA Progress" column.

- Purpose: calibrated comparison across Intelligence Index versions. A 20
  under one AA index version is not a 20 under another; Progress Index v1
  is AA's IRT-linked longitudinal scale (anchored at o3-mini (high) = 220)
  built exactly for that comparison. It is a DIFFERENT metric from
  `intelligence_score` — never copy Progress values into ai.json, never
  rescale them into index scores, and keep the two columns separate.
- Source: https://artificialanalysis.ai/evaluations/artificial-analysis-progress-index
  embeds ~494 model records with a per-model `score` field (the Progress
  value) plus slug, name and releaseDate — use releaseDate to disambiguate
  dated variants (e.g. `deepseek-v4-flash` IS the 0731 release). The
  /trends page only carries 28 defaults; individual model pages have no
  numeric Progress field. Verified 2026-11-24. Methodology:
  https://artificialanalysis.ai/methodology/progress-index.
- Every hardware.json model should have a row here (maintainer request,
  2026-11-24) — the Progress column is the table's calibrated cross-version
  score. If a model is missing from the Progress evaluation page (e.g.
  Inkling 2 Mini as of 2026-11-24), it has no published value yet: leave
  the row out and the cell renders `*`; never invent or extrapolate.
  data.test.ts enforces that every progress row joins a hardware row.
- Name rows so `modelMatchKey` matches the hardware row (exact after
  parenthetical stripping, or differing only by parameter-size tokens).
## gpu.json — GPU specifications

Row shape: `{ "model", "date", "memory", "memory_type",
"memory_bandwidth_gbs", "fp16_tflops" }`.

- `model` and `date` are required; `memory_type`, `memory_bandwidth_gbs`,
  and `fp16_tflops` may be `null` when genuinely unknown.
- `date` is `"YYYY"` or `"YYYY-MM"`; `memory` is a string and may carry a
  range (`"80 GB"`, `"40-80 GB"`).
- `fp16_tflops` is the DENSE FP16/BF16 tensor number — the column is
  titled "Dense FP16 TFLOPS". NVIDIA marketing pages often lead with the
  sparse figure (2× dense); always use dense and say so in the PR body.
- Use exact marketing names and treat variants as separate rows:
  `RTX Pro 6000 Blackwell` vs `RTX Pro 6000 Server Edition` are different
  parts with different specs (a past fix renamed one and corrected its
  dense FP16), and datacenter parts split into `(SXM)` and `(PCIe)` rows
  when their specs differ (see the A100/H100 pairs).
- Sources, in rough order of authority: NVIDIA product pages and
  newsroom (`nvidia.com/en-us/data-center/...`, `nvidianews.nvidia.com`),
  TechPowerUp GPU database (`techpowerup.com/gpu-specs/`), ThunderCompute
  spec guides, Wikipedia microarchitecture pages, Inferbase GPU catalog.
  Cross-check bandwidth and TFLOPS against at least two sources; note
  conflicts and which value won in the PR body.
- Every source used goes into the `gpuSources` list in `App.tsx`, which
  renders as the "Sources:" line under the GPU table. Add new links
  there and dedupe (a past PR existed just to dedupe these); the page
  footer intentionally keeps only the non-GPU sources (Artificial
  Analysis, HuggingFace).

## machines.json — Local AI Machines (vendors and price points)

Row shape: `{ "machine", "chip", "vram_gb", "memory_bandwidth_gbs",
"price_usd", "url" }`, ordered by `vram_gb` descending, one row per
machine (`data.test.ts` enforces both).

- `machine` is the exact marketed configuration including chip and year
  (`Mac Studio (M5 Ultra, 2026)`); configurations are separate rows when
  VRAM, bandwidth, or price differ (M5 Ultra 256 GB vs M5 Max 128 GB).
- `vram_gb` is the memory usable for inference (Apple unified memory
  counts); `memory_bandwidth_gbs` is the vendor's own figure,
  cross-checked against a second source.
- `price_usd` is the vendor list price of THAT configuration, not the
  product line's entry price — the table answers "what does a box that
  runs these GGUF sizes cost". Record which configuration was priced in
  the PR body.
- `url` is required and must substantiate the configuration and price
  (precedent: Daring Fireball's Mac configurations-and-pricing post,
  2026-08). Vendor spec pages (Apple, NVIDIA) are primary for specs;
  independent pricing journalism is preferred for price context. Every
  source also goes into `machineSources` in `App.tsx`, rendered under
  the Local Hardware table.
- Keep the table short and useful: machines someone would actually buy
  to run the hardware.json GGUF sizes (Mac Studio tiers, DGX Spark).
  Skip datacenter-only rigs.

## Validation and PR workflow

- `data.test.ts` holds the cross-file invariants (hardware↔AI name
  matching, ordering, uniqueness); `acceptance.test.tsx` asserts every
  data row renders in its UI listing. Update both in the same commit as
  the data (Red/Green TDD).
- From `app/`, run `npm test` and `npm run build`. No task is complete
  with failing tests.
- Update `architecture.md` only if structure or behavior changed;
  data-only additions usually do not require it.
- Branch off the latest `main`, commit with a short lowercase prefix
  matching repo history (`feat:`, `tweak:`, `fix:`, `data:`), push, and
  open the PR with `gh pr create --base main`. Include the
  `Co-authored-by: factory-droid[bot] <138933559+factory-droid[bot]@users.noreply.github.com>`
  trailer.
- Push auth: reuse the authenticated `gh` session via
  `git config credential.helper "!gh auth git-credential"` (or a one-off
  `git -c credential.helper='!gh auth git-credential' push`), and set a
  repo-local `user.name`/`user.email` if git has no identity.
- The PR body lists every source consulted per row, flags `null`s and
  dense-vs-sparse calls, and notes any dropped candidates.

## Repo guardrails

- `/KERNEL/` is immutable and human-authored; never edit it, and the
  kernel wins any conflict with derived files.
- Keep business logic in `app/src/models/`; views stay dumb.
