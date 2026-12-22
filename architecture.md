# Architecture

AI model benchmarks dashboard: visualizes, filters, and sorts embedded model
benchmark datasets, a dated news feed, HuggingFace estimated hardware sizes
for dynamic quants (UD-IQ1_M, UD-Q2_K_XL, UD-Q4_K_XL), NVIDIA GPU specifications, and
unified-memory local-AI machines (Mac, DGX Spark, Strix Halo). It
currently renders Artificial Analysis scores. Models can be toggled
in/out of the chart
individually, filtered by vendor via the provider preset buttons, or
restricted to open-weight models via the "Open Weights"
preset. Derived from the immutable
[`/KERNEL/`](./KERNEL/); if anything here conflicts with the kernel, the kernel
wins.

## Stack

- **Vite + React 18 + TypeScript** (`app/`)
- **MUI** (`@mui/material`) for the UI, light-mode defaults per `KERNEL/DESIGN.md`
- **@mui/x-charts** for the bar chart
- **Vitest + Testing Library** for Red/Green TDD
- **Go** (`tools/benchtool/`) for the benchmark-lookup CLI used by the
  `.agents/skills/` workflows: fetches source pages and prints just the
  fields the agent needs (AA model score/provider/open-weights/release,
  index version, precise total evaluation cost and its provenance/precision,
  every leaderboard variant's release date via `aa-releases`, news-page
  date signals) so whole pages stay out of
  context, and inserts rows into the data JSON with the repo's formatting,
  ordering, and dedupe conventions (`news-add`, `ai-add`, `ai-set-released`)

## Maintaining local inference data

[Open-weight research](.agents/skills/research-open-weight-models/SKILL.md)
covers model artifacts. [Hardware research](.agents/skills/research-ai-hardware/SKILL.md)
covers physical devices. A local inference comparison can use both.

```mermaid
flowchart TD
    Q[What can I run locally?] --> W[Find weights across publishers]
    Q --> D[Verify device configuration]
    W --> U[Unsloth dynamic quants and AA Progress]
    W --> R[Other formats and serving resources]
    D --> G[GPU specifications]
    D --> M[Local machine prices and memory]
    U --> H[Compare file sizes with usable memory]
    M --> H
    G --> H
```

## Layering (DDD / MVC)

The domain is encapsulated in `app/src/models/`; business logic is kept out of
the views. The `App` component is the controller (owns state and data flow).

```mermaid
flowchart TD
    AIJSON["data/ai.json<br/>(embedded current ledger)"] --> App["App.tsx<br/>(controller)"]
    AIHIST502["data/ai-2026-12-16.json<br/>(embedded v5.0.2 backfill)"] --> App
    AIHIST432["data/ai-2026-10-27.json<br/>(embedded v4.3.2 backfill)"] --> App
    AIHIST42["data/ai-2026-09-04.json<br/>(embedded v4.2 backfill)"] --> App
    AIHIST411["data/ai-2026-08-11.json<br/>(embedded v4.1.1 backfill)"] --> App
    AIHIST402["data/ai-2026-02-19.json<br/>(embedded v4.0.2 backfill)"] --> App
    AIHIST["data/ai-2025-12-30.json<br/>(embedded v3.0 backfill)"] --> App
    NEWSJSON["data/news.json<br/>(embedded)"] --> App
    DECISIONJSON["data/decision.json<br/>(embedded AA Decision Index v1.0)"] --> App
    HWJSON["data/hardware.json<br/>(embedded)"] --> App
    PROGJSON["data/progress.json<br/>(embedded AA Progress Index)"] --> App
    GPUJSON["data/gpu.json<br/>(embedded)"] --> App
    MACHINEJSON["data/machines.json<br/>(embedded)"] --> App
    App -->|parse + validate| Models["models/<br/>parse, sort, types"]
    Models -->|INV-001 gate| Validated["ModelEntry[] per source"]
    App -->|sorted table rows + selected ids| Dashboard["views/Dashboard"]
    Dashboard --> DecisionChart["IntelligenceBarChart<br/>(Decision Index; top section)"]
    Dashboard --> DecisionDetails["DecisionModelsDetails<br/>(collapsed company-color legend + version selector)"]
    Dashboard --> ChartA["IntelligenceBarChart<br/>(Artificial Analysis)"]
    Dashboard --> Menu["SectionMenu<br/>(fixed hamburger, top right; anchor link per section)"]
    Dashboard --> News["NewsSection<br/>(collapsed; top-3 preview always visible)"]
    Dashboard --> Pareto["ParetoFrontierSection<br/>(collapsed by default)"]
    AA["Artificial Analysis<br/>/models page"] -->|"one model per request"| Benchtool["benchtool aa-model<br/>text or JSON"]
    Benchtool -->|"score + precise total cost, same index version"| AIJSON
    App -->|"selected rows + optional same-version effort siblings"| ParetoMath["models/pareto<br/>(expandSelectedEffortVariants,<br/>paretoSnapshotFromModels, frontier)"]
    ParetoMath -->|"published snapshot for the selected version + models (sample:false)"| Dashboard
    Pareto --> ParetoController["controllers/useParetoDataset<br/>(pasted preview overrides published until reload)"]
    ParetoController -->|"parseParetoDataset; INV-001"| ParetoData["Validated pasted snapshot"]
    ParetoData --> Pareto
    Pareto --> InteractivePareto["ParetoChart<br/>(log cost, linear intelligence)"]
    ParetoMath --> InteractivePareto
    ParetoSample["data/pareto.json<br/>(fictional sample)"] -->|"download link: paste-format example"| Pareto
    ParetoPNG["public/images/artificial-analysis-pareto-frontier.png"] -->|"copied unchanged by Vite; app-relative URL"| Pareto
    Dashboard --> Table["ModelTable<br/>(collapsed by default; sortable + selectable)"]
    Dashboard --> HistAA["HistoricalIntelligenceCharts<br/>(collapsed v4.2 + v4.1.1 + v4.0.2 + v3.0 captures)"]
    HistAAPNG["public/images/2026-08-11-artificial-analysis-index*.png<br/>public/images/2026-02-19-artificial-analysis-index*.png<br/>public/images/2025-12-30-artificial-analysis-index*.png"] -->|"copied unchanged by Vite; app-relative URLs"| HistAA
    Dashboard --> HWChart["HardwareChart<br/>(dynamic quant sizes)"]
    Dashboard --> HWTable["HardwareTable<br/>(sortable hardware details)"]
    Dashboard --> GPUTable["GpuTable<br/>(collapsible + sortable GPU specs)"]
    Dashboard --> LocalHW["LocalHardwareTable<br/>(sortable local machines)"]
    Dashboard --> Footer["Footer (source credits + shared SiteFooter from johnutilsjs/ui)"]
    Table -->|onSortChange / onToggleEntry| App
```

### Domain (`models/`)

| File | Responsibility |
| --- | --- |
| `types.ts` | `ModelEntry`, `DecisionEntry`, `NewsEntry`, `HardwareEntry`, `GpuEntry`, `MachineEntry`, `MachinePricePoint`, their raw JSON shapes, and benchmark sort types; `ModelEntry.open_weight` is always present after parse; `ModelEntry.color` is the explicit bar color carried from `ai.json`; `ModelEntry.released` is the release date (`YYYY-MM-DD` or null); `ModelEntry.aa_version` is the required Intelligence Index version tag carried from `ai.json` (`ModelEntry.id` stays versionless so selections survive version switches); `ModelEntry.cost_usd` is the optional total benchmark run cost carried from `ai.json`; `ModelEntry.unusable` is the optional maintainer experiential warning flag carried from `ai.json` (visual only, never a score change) |
| `parse.ts` | `parseModelEntries`, `parseDecisionEntries`, `parseNewsEntries`, `parseHardwareEntries`, `parseProgressEntries`, `parseGpuEntries`, `parseMachineEntries`, and `InvariantError`; upholds **INV-001** (every model has a provider) and structural guards at the single gate. Decision entries (model, provider, score, color) are validated and sorted score-descending before reaching the view. News URLs and ISO dates are validated, copied, and sorted newest first before reaching the view; model release dates share the same strict calendar-date guard (`MODEL-RELEASED`), and index version tags are shape-checked (`MODEL-AA-VERSION`). Hardware entries are validated (provider, model, total_params, url required; quant sizes nullable). Progress entries are validated (provider, model required; numeric `progress`). GPU entries are validated (model, date required; memory, memory_type, memory_bandwidth_gbs, fp16_tflops nullable). Machine entries are validated (machine, chip, vram_gb, url required; memory_bandwidth_gbs, price_usd nullable). Optional price history has at least two strictly ordered YYYY-MM points with positive prices, and its latest price must equal price_usd (`MACHINE-PRICE-HISTORY`) |
| `merge.ts` | `mergeHardwareIntelligence`, `mergeHardwareProgress`, `modelMatchKey`; attaches each hardware row's intelligence score and AA Progress value via a normalized model-name match. `modelMatchKey` ignores parenthetical effort suffixes and "preview". The only prefix fallback is a unique match differing solely by parameter-size tokens ("550B", "2.4T", "A55B") — version or variant words ("Kimi K3" vs "Kimi K3.1 Pro", "GLM-5.3 Flash" vs "GLM-5.3") are different models and never inherit each other's values. Intelligence callers pass the newest version's block only (see `App.tsx`), since a hardware row carries a single score; Progress is a separate IRT-linked cross-version metric and is never merged into `intelligence_score` |
| `version.ts` | `compareAAVersions`, `aaVersionsDesc`, `filterByAAVersion`; numeric newest-first ordering of the `aa_version` tags present in a row set, and the per-version row slice the dashboard renders |
| `sort.ts` | `sortModels`, `nextSortState`, `DEFAULT_SORT` (score desc) |
| `filter.ts` | `openWeightIds`, `presetSelectionIds`, `applySelectionOverrides`, `nextSelectionOverrides`; composable Open Weights/provider presets plus persistent explicit per-row includes/excludes. `providerColorMap` maps each provider to its chart bar color (first row with a color wins) for the provider buttons' outlines |
| `decision.ts` | `decisionCompanies`, `DecisionCompany`; the company → models grouping behind the Decision Models Details legend |
| `index.ts` | Public re-exports |

`data/ai.json` tracks the Artificial Analysis Intelligence Index, keeping one
row per model **per index version**: every row carries `aa_version` (e.g.
`v4.3`, the tags from AA's methodology version history, enforced by
`MODEL-AA-VERSION` in `parse.ts`). A methodology refresh augments the file —
the re-measured rows are inserted as a new block and the previous block is
kept — so older snapshots survive and score variance stays visible in the
data itself. Rows are grouped newest version block first, score descending
within a block (ties keep file order; `benchtool ai-add` maintains both).
Benchtool retains each existing row's raw JSON: `ai-add` leaves it
byte-identical, and `ai-set-released` patches only the `released` value.
Maintainer fields such as `unusable` and `unusable_reason`, plus fields from
future schema revisions, therefore survive CLI rewrites. A model never
re-measured under a version simply has no row in that block. The
chart and Model Details table show one version at a time, switched by the
toggle in the Model Details summary (the details section sits directly below
the chart, so its summary is the version control center); hardware rows
always merge their score
from the newest block. Entry ids are versionless (`provider:model`), and a
version switch resets the selection to exactly the shown version's models
(carrying a selection across snapshots with different model sets produced
charts showing only a stray shared model). Each superseded index version is
kept as an immutable point-in-time snapshot file: the v5.0.2 snapshot is the
2026-12-16 capture in `data/ai-2026-12-16.json`, the v4.3.2 snapshot is the
2026-10-27 capture in `data/ai-2026-10-27.json`, the v4.2 snapshot is the
2026-09-04 capture in `data/ai-2026-09-04.json`, the v4.1.1
snapshot is a 2026-08-11 backfill kept in `data/ai-2026-08-11.json`, the
v4.0.2 snapshot a 2026-02-19 backfill kept in `data/ai-2026-02-19.json`, and
the v3.0 snapshot a 2025-12-30 backfill kept in `data/ai-2025-12-30.json`,
all concatenated with `ai.json` at parse time. `ai.json` itself holds only
the current ledger (the newest index version, today v5.1); snapshot files
are never merged into it, so the toggle lists v5.1, v5.0.2, v4.3.2, v4.2, v4.1.1, v4.0.2, and v3.0.
A composition-changing revision (v5.0.2 → v5.1, 2026-12-19: CritPt v2 replaced
by FrontierPhysics, AutomationBench-AA 1.5, GDP.pdf v1.1) instead freezes the
whole previous ledger into its dated archive and rebuilds `ai.json` from the
new version's model pages; models AA has not re-measured under the new suite
exist only in the archive.
A minor regrade that keeps the same evaluation suite (v5.0 → v5.0.1, CritPt
v2 robustness fixes, 2026-11-04; v5.0.1 → v5.0.2, 2026-11-27) is applied as an in-place retag of the whole
ledger — AA regrades every measured model, so every row takes the new tag and
no archive file is created. Rows whose rounded score did not move keep their
values, but scores and costs are still re-verified per model page: a regrade
can move a total cost without moving the displayed score. Every row carries a
verified `released` date sourced from the Artificial Analysis leaderboard
(`benchtool aa-releases`). A row may also carry `cost_usd`: the precise total
Artificial Analysis charges to run the index on that model, read from the
same model page under the same index version as the score
(`benchtool aa-model <slug> --json`; when the page's Comparison Summary
carries no total — typical of effort variants — benchtool falls back to the
`intelligenceIndexCost.total` embedded in the page's JSON payload and reports
`total_cost_source: embedded_payload`). The key is omitted when AA publishes no
precise total (a $0 total is also omitted — the Pareto log cost axis cannot
plot it), and `parse.ts` rejects non-positive or non-numeric values
(`MODEL-COST`). The `cost_usd` column powers the Pareto default snapshot
(see `ParetoFrontierSection` below).

Different Intelligence Index versions use different evaluation suites;
their raw aggregate scores are not a continuous capability scale.
AA's separate Progress Index v1 links older and newer models through
overlapping evaluations. Progress scores are not Intelligence Index scores
and do not enter `ai.json` or the Pareto snapshot. See the verified
[historical baseline findings](docs/aa-historical-baselines-2026-10-29.md).

`data/decision.json` tracks the Artificial Analysis Decision Index (v2.1
since 2026-11-18), a composite index testing decision models across
document decisions and extraction, tool calling, knowledge, reasoning and
invariance. One row per decision model per index version (model, provider,
score, aa_version, color); scores are the rounded integers AA displays,
colors mirror AA's per-creator colors (AA's capture reused colors across
creators — four shared #000000 — so since 2026-11-14 those rows carry each
vendor's brand color instead: Liquid AI's per AA's current chart, the rest
per their own sites; a company that is also a known Intelligence Index
provider carries its ai.json color in the data — synced at data-entry
time, with no runtime recoloring), and the rows mirror the default
decision-model selection on AA's evaluations page: contestants with
`kind: decisionModel` and `isDefault: true` (the payload's `defaultSlugs`
array was replaced by the per-contestant flag in early November 2026).
Language-model comparisons are excluded even when flagged default, since
"Include language models" defaults to off. The maintainer additionally
excludes AA-default dominated cheap/fast variants (v1.0: Decider Flash
v1.2, Drex 2.0; v2.1: Decider Flash v1.3, Drex 2.0) — noise in a class
that is already cheap and fast. The current file holds only the newest
index version (20 rows as of 2026-12-22); superseded versions live in dated
`decision-YYYY-MM-DD.json` snapshots (v1.0: `decision-2026-11-04.json`),
concatenated at parse time so the Decision Models Details summary's
version selector can show each snapshot — the same pattern as the
intelligence ledger's backfills. The file carries `source`, `methodology`,
`aa_version`, and `captured` metadata; a refresh archives the outgoing
version into a new dated snapshot and verifies the new version against
AA's explicit Decision Index methodology history, not score movement. AA
also publishes task pricing and latency; our chart stays score-only, and
task pricing is never treated as an Intelligence Index total evaluation
cost.

### Presentation (`views/`)

All views are pure (props in, callbacks out, no business logic):

- `IntelligenceBarChart` - vertical bars sorted by the controller (highest on
  the left by default), horizontally scrollable so labels stay readable,
  with `unusable`-flagged rows getting a dashed warning-colored bar
  outline, muted fill, and struck-through x-axis label (per-index CSS
  rules, same technique as the no-data italics),
  colored by the explicit `color` field each `ai.json` row carries, falling
  back to a provider/model-family lookup when a row carries no color, with
  diagonal
  x-axis labels. Models whose row carries no `cost_usd` for the shown
  version (AA publishes no data for them there — e.g. Nemotron and Mistral
  on v4.1.1) get italic x-axis labels, applied as per-index CSS rules on
  `MuiChartsAxis-tickContainer:nth-of-type(...)` because MUI X
  `tickLabelStyle` styles every tick label uniformly; score-only charts
  (the Decision Index) pass `italicsForMissingCost={false}` so
  nothing renders italic. The row contract is the minimal `BarChartEntry`
  (model, provider, score, optional color and cost), which both `ModelEntry`
  and `DecisionEntry` satisfy; the Decision Index section at the very top of
  the page reuses this chart (bars colored by the creator colors in
  `data/decision.json`, plus the collapsed Decision Models Details legend;
  no table and no toggles). The chart shows each
  bar's score above the bar in small
  secondary-colored text (MUI X `barLabel: 'value'` with
  `barLabelPlacement: 'outside'`, gated by the `barValues` prop) and starts
  the y-axis near the lowest score to cut empty space (`yMin`). The section
  heading carries a plain "Source" link beside it (to the AA homepage).
  MUI X sets `touch-action: pan-y` on its chart layer container (zoom
  support), which would block horizontal touch scrolling of the chart's
  overflow container; the scroller overrides it via the container's stable
  `MuiChartsSurface-root` utility class (the emotion-labeled class exists
  only in non-production builds, so keying on it breaks mobile scrolling in
  the deployed bundle).
- `DecisionModelsDetails` - collapsible (Accordion, collapsed by default) legend
  for the Decision Index chart: one row per company with its chart-color
  swatch and the models it makes (name and score), grouped via
  `models/decision.ts`. Colors come straight from decision.json, which
  reuses ai.json colors for known providers (synced at data-entry time).
  When more than one index version exists, the accordion summary carries
  the Decision Index version selector (same click-does-not-toggle pattern
  as Model Details), switching the chart and legend together.
- `ModelTable` - collapsible (Accordion, collapsed by default) sortable table;
  rows flagged `unusable` render a struck-through model name and a
  dotted-underlined score, both with a hover explanation (inline styles so
  acceptance tests can assert them);
  headers `Intelligence`, `Model Name`, `Provider`, `Released`, and
  `Benchmark cost USD`; click headers to
  toggle asc/desc (default: intelligence descending). When the data carries
  more than one index version, the accordion summary carries the
  index-version `ToggleButtonGroup` that drives both the chart and the table
  (clicks do not toggle the accordion). The release date renders
  in italics after the provider,
  `*` when unknown; ISO dates sort chronologically and unknown
  dates sort last in both directions. The cost column shows the total
  benchmark run cost as USD (`*` when AA publishes no precise total, sorting
  last in both directions) with an italic footnote ("USD Cost to Run
  Artificial Analysis Intelligence Index") below the table. The table scrolls
  horizontally on narrow
  viewports. Model names are buttons; clicking toggles the
  model's inclusion in the chart while the row remains visible when
  deselected, with a gray background, faded text, and an eye-off icon; selected
  rows carry an eye icon. These choices are explicit overrides to the preset,
  shown as `+ Model`/`− Model` chips in the filter area and preserved when
  major filters later change. An "Open Weights" toggle
  sits immediately to the right of the title in the accordion summary,
  followed by one toggle button per provider present in the shown version
  (alphabetical, grouped as "Provider filter"); clicking them does not toggle
  the accordion. The provider buttons are additive/subtractive: the selection
  becomes the union of the chosen vendors' rows (every row when none are
  chosen), and Open Weights narrows that to open-weight models. Each
  provider button's outline is the provider's chart bar color
  (`providerColorMap`), so the buttons double as the chart's color key; the
  outline is an inline style so MUI's selected/hover styles never override
  it.
- `Footer` - composes the shared `SiteFooter` (`johnutilsjs/ui`, `repo="benchmarks"`, centered built-by line + source links) with the credits for the non-GPU data sources,
  [Artificial Analysis Intelligence Index v5.1](https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5-1)
  (the label names the newest index version present in `ai.json`; bump both
  the label and the URL when a new version block lands — link the
  announcement article when one exists, otherwise the methodology page whose
  version history is the version authority) and
  [HuggingFace](https://huggingface.co/unsloth), and links to the
  [GitHub repository](https://github.com/johnpfeiffer/benchmarks) with an inline
  GitHub SVG mark. GPU-specific source links are rendered uniquely below the
  GPU specifications table rather than duplicated here.
- `NewsSection` - outlined collapsible panel immediately below the lead chart (the intelligence chart; the Decision Index section above it is chart-only),
  collapsed by default and user-expandable, titled "Hand Picked News" with a
  small fresh-tomato SVG mark. The top 3 links of the current sort stay
  visible below the header; clicking the header expands the panel to reveal
  the remaining entries. (MUI Accordion moves every child after the summary
  into the collapsed region, so the disclosure is built from ButtonBase +
  Collapse to keep the preview outside it.) Each row shows the ISO
  publication date in an
  unobtrusive light-gray left column alongside the URL link (which also carries
  the date as a hover title). A subtle `TableSortLabel` on the date header
  toggles between descending (default, newest first) and ascending; the sort is
  local `useState`/`useMemo` in the component and does not affect controller
  state.
- `ParetoFrontierSection` - outlined accordion between the news and the model
  details table, collapsed by default and user-expandable, titled "Pareto
  Frontier". The chart follows the Model Details version and model selections:
  the controller derives the published snapshot from the Intelligence chart's
  selected rows carrying `cost_usd` (`paretoSnapshotFromModels(chartEntries,
  version, date)` in `models/pareto.ts`), dated by the version's archive
  capture (`INTELLIGENCE_SNAPSHOT_DATES` in `data/intelligenceSnapshots.ts`,
  covering every archived version with or without captured chart images; the
  current ledger uses `PARETO_SNAPSHOT_DATE`,
  the date its model pages were last read), so the chart is real measured
  data (`sample: false`) and stays single-version: each point pairs the score
  and cost read from the same AA model page under that index version. A
  selection with no costed rows shows a notice instead of a chart (the real
  data's per-version cost coverage is pinned in `data.test.ts`). "Show all
  effort levels" (off by default) first calls
  `expandSelectedEffortVariants(chartEntries, activeVersionEntries)`, adding
  every sibling with the same normalized model family, provider, and index
  version. Each sibling supplies its own score/cost, uncosted rows remain
  unplotted, and Intelligence selection is unchanged. Pasted data overrides
  the published snapshot for the browser session, including across version,
  selection, and effort-toggle changes, until "Reload published data" restores the
  current version and models' snapshot. `models/pareto.ts` validates pasted
  imports (provider
  INV-001, unique model variants, positive finite cost, intelligence 0–100,
  snapshot date, benchmark version, explicit sample status) via
  `controllers/useParetoDataset`. The constants `PARETO_SNAPSHOT_AA_VERSION`,
  `PARETO_SNAPSHOT_VERSION`, and `PARETO_SNAPSHOT_DATE` describe the current
  ledger default and are bumped with each `ai.json` re-snapshot.
  `ParetoChart` renders an SVG scatter plot with logarithmic USD cost, linear
  intelligence, provider colors, optional labels, and hover/focus/tap details.
  The target inputs start at a $1,000 cost ceiling and an intelligence floor
  of 42. The green area uses strict `cost < X && intelligence > Y` thresholds. The
  dotted frontier trail is recomputed from the currently displayed points on
  every selection change, independently of thresholds: another point
  must have no higher cost and no lower intelligence, with at least one strict
  improvement, to dominate a point. Identical tradeoffs remain on the frontier.
  The trail skips the cheapest frontier point
  (`paretoFrontierTrail`): that point sits far left of the price cluster as a
  stray dot (today gpt-oss), so the dotted line starts at the
  second-cheapest frontier point while the stray dot keeps its frontier
  status in point labels and details.
  Pasted JSON is validated before replacing the current preview; invalid data
  leaves the previous chart intact. Imports last until refresh. Reload restores
  the currently selected ai.json-derived published snapshot. The bundled
  `data/pareto.json` keeps
  its fictional sample rows purely as the paste-format example behind the
  download link. See [data format](docs/pareto-data.md).
  A collapsed reference panel retains the static captured snapshot of Artificial Analysis'
  "Intelligence Index vs. Cost to Run" scatter chart (dotted Pareto line,
  provider-colored dots) from `public/images/artificial-analysis-pareto-frontier.png`.
  Vite copies it unchanged to `dist/images/`. The view uses the relative URL
  `images/artificial-analysis-pareto-frontier.png`, matching AIEWF's public
  image pattern. The deployed host injects `<base href="/benchmarks/">`, so
  the browser requests `/benchmarks/images/artificial-analysis-pareto-frontier.png`;
  local root development resolves it under `/images/`. Do not import the PNG
  or add a leading slash: the previous bundled `/assets/...` URL bypassed the
  app base and returned HTTP 404. The image is
  scaled responsively with descriptive alt text, plus a caption crediting and
  linking to Artificial Analysis with the capture date.
- `HardwareChart` - grouped bar chart comparing dynamic
  quant (UD-IQ1_M, UD-Q2_K_XL, UD-Q4_K_XL) estimated hardware sizes
  across models, sourced from Unsloth GGUF releases on HuggingFace. Entries
  are sorted by total params descending (largest first, left to right).
  Models without a given quant appear on the x-axis but their bars are
  omitted. The size axis is capped at 1,500 GB so the trillion-param giants
  do not flatten the smaller models' bars. Includes a source chip linking
  to HuggingFace.
- `HardwareTable` - sortable table of hardware details titled "Unsloth Open
  Weight Hosting Sizes"; headers `Model`,
  `Provider`, `Intelligence (<aaVersion>)`, `AA Progress`, `Total Params`, `UD-IQ1_M (GB)`,
  `UD-Q2_K_XL (GB)`, `UD-Q4_K_XL (GB)`, `Other format`, `Other size (GB)`;
  click headers to toggle asc/desc. Model names link to their HuggingFace
  model pages. Missing quants and optional non-UD artifact fields render as
  `*`. The chart plots only the three UD columns; other artifact sizes stay
  in the table so they cannot be mistaken for UD quants.
  The `Intelligence` column is attached by the controller
  (`mergeHardwareIntelligence`) via the normalized `modelMatchKey`
  model-name match, with a unique size-suffix-only prefix fallback (e.g.
  "Nemotron 3 Ultra 550B"); models without an `ai.json` row render `*`.
  The `AA Progress` column comes from `progress.json` via
  `mergeHardwareProgress` (null renders `*`). A caption states that
  intelligence scores are comparable only within their labeled index version
  and that AA Progress is AA's separate IRT-linked cross-version scale
  (anchored at o3-mini (high) = 220), linking the Progress methodology.
  Default sort is intelligence descending (highest first; unscored rows last
  in both directions). Sort is local
  `useState`/`useMemo` in the component. Total params are parsed to billions
  for numeric sorting (e.g. "2.8T" -> 2800).
- `GpuTable` - collapsible (Accordion, expanded by default) sortable table of
  GPU specifications; headers `GPU Model`, `Date`, `Memory`, `Memory Type`,
  `Mem BW (GB/s)`, `Dense FP16`; click headers to toggle asc/desc. Missing
  values render as `*`. Default sort is date descending (newest first). Sort
  is local `useState`/`useMemo` in the component. GPU source links are
  rendered as plain links below the table.
- `LocalHardwareTable` - sortable table of unified-memory machines for local
  inference; headers `Machine`, `Chip`, `Unified Memory (GB)`,
  `Mem BW (GB/s)`, `Price (USD)`; click headers to toggle asc/desc. Machine
  names link to their source pages. Missing values render as `*`. Prices
  render as `$9,499`-style USD. Rows with `price_history` also render an
  increase/decrease icon whose hover/focus tooltip lists each dated price,
  configuration note, and source link. Default sort is unified memory descending
  (largest first). Sort is local `useState`/`useMemo` in the component.
  Machine source links (Daring Fireball, NVIDIA, Dell, Micro Center, Framework) are rendered as
  plain links below the table.
- `HistoricalIntelligenceCharts` - outlined accordion below the Pareto
  section, collapsed by default, titled "Historical Artificial Analysis
  Intelligence charts". It renders the `HISTORICAL_SNAPSHOTS` list (newest
  version first): the v4.2 captures from 2026-09-04
  (`public/images/2026-09-04-artificial-analysis-index.png` and
  `...-eval-cost-usd.png`), the v4.1.1 captures from 2026-08-11
  (`public/images/2026-08-11-artificial-analysis-index.png` and
  `...-eval-cost-usd.png`), the v4.0.2 captures from 2026-02-19
  (`public/images/2026-02-19-artificial-analysis-index.png` and
  `...-eval-cost-usd.png`), and the v3.0 captures from 2025-12-30
  (`public/images/2025-12-30-artificial-analysis-index*.png`), via relative
  `images/...` URLs (same `<base
  href="/benchmarks/">` contract as the Pareto reference image), with alt
  text. Each snapshot block opens with one bold header — the capture date,
  the version, and "Artificial Analysis Highlights:" — linking to that
  version's methodology page archived on the Wayback Machine (AA replaces
  the live page when a new methodology ships), followed by the `highlights`
  summary text and the captures. Expansion is controlled by the Dashboard: when the version selector
  shows a version with captures (`HISTORICAL_AA_VERSIONS`: v4.2, v4.1.1,
  v4.0.2, v3.0), a "Scores and costs predate the current index version" link appears
  below the chart and opens this section via its `#historical-aa-title`
  anchor.
- `Dashboard` - layout opening with the Decision Index section (chart only,
  sourced from `data/decision.json` with a Source link to AA's Decision Index
  article), then the intelligence chart with the
  collapsed-by-default enriched details table directly below it, then news
  (collapsed by default with its top 3 links visible), the Pareto Frontier,
  and the historical-charts expander, then the HuggingFace estimated
  hardware chart and table ("Unsloth Open Weight Hosting Sizes"), collapsible GPU
  specifications table with source links below, then a Local Hardware section
  ("Local AI Machines") with source links below, then footer. The Model
  Details summary carries the index-version toggle (MUI `ToggleButtonGroup`)
  that swaps the chart and details table between the version blocks of
  `ai.json` plus the v5.0.2, v4.3.2, v4.2, v4.1.1, v4.0.2, and v3.0 backfills
  (`data/ai-2026-12-16.json`, `data/ai-2026-10-27.json`, `data/ai-2026-09-04.json`, `data/ai-2026-08-11.json`, `data/ai-2026-02-19.json`,
  `data/ai-2025-12-30.json`); with the details table directly below the
  chart, a separate chart-header toggle would be duplicative, so this summary
  toggle is the only selector. It renders
  only when the data carries more than one version. When a version with
  historical captures (v4.2, v4.1.1, v4.0.2, or v3.0) is shown,
  a "Scores and costs predate the current index version" link below the chart
  opens the historical charts section (the only local UI state Dashboard
  holds).

### Controller (`App.tsx`)

Parses embedded JSON once (`useMemo`) from the shared
`data/intelligenceSnapshots.ts` list (also consumed by the acceptance
suite, so the test mirror cannot drift when an archive lands) — `ai.json`
concatenated with the
`ai-2026-12-16.json` v5.0.2, `ai-2026-10-27.json` v4.3.2, `ai-2026-09-04.json` v4.2, `ai-2026-08-11.json` v4.1.1, `ai-2026-02-19.json` v4.0.2, and
`ai-2025-12-30.json` v3.0 backfills, plus
validated newest-first news,
HuggingFace hardware entries plus beyond-Unsloth resource links
(`hardwareResources` in `App.tsx`: quant releases and serving recipes
rendered under the hardware table), GPU specification entries, and local machine
entries, holds the selected index version, the table `SortState` and selected
model
IDs for the intelligence chart, computes sorted/chart-visible entries from the
selected version's block (`filterByAAVersion`), and
forwards header clicks through `nextSortState`. Hardware rows merge their
intelligence score from the newest version's block only, regardless of the
selected view version, and separately merge their AA Progress Index value
from `progress.json` (AA's IRT-linked cross-version scale; source: the
https://artificialanalysis.ai/evaluations/artificial-analysis-progress-index
payload's per-model `score` field, ~494 records verified 2026-11-24,
covering every hardware-table model; older values cross-checked against
`docs/aa-historical-baselines-2026-10-29.md`). Deselected models are
filtered out of the chart while their rows stay visible in the table. A
version switch resets the selection to exactly the shown version's models and
clears the "Open Weights" and provider preset flags, so the table and chart
always reflect
the chosen snapshot with no leftover state from another version. Within one
version, `presetSelectionIds(entries, providerFilters, openWeightsOnly)`
supplies the base set and `applySelectionOverrides` layers explicit row
choices over it, so filter changes never discard manual intent. The table
graying/fading and both charts follow that effective selection. Pareto optionally
expands those rows to same-version effort siblings before calling
`paretoSnapshotFromModels`, without feeding the expansion back into
Intelligence. Mounted at the router index route
(react-router retained).

## Invariants

- **INV-001** - Every model has a provider. Enforced in `parse.ts`; any
  violation throws `InvariantError` with the offending index before the data
  reaches the view layer.

## User Journey

```mermaid
journey
  title Benchmark dashboard
  section Open
    Load app: 5: User
    JSON parsed + INV-001 validated: 3: System
  section Explore Intelligence
    See Artificial Analysis chart (score desc): 5: User
    Read scores inside the chart bars: 4: User
    Open Artificial Analysis from source chip: 4: User
    Scroll chart horizontally for labels: 4: User
    See the top 3 Hand Picked News links: 4: User
    Expand Hand Picked News for the full dated list: 4: User
    Toggle news date sort asc/desc: 3: User
    Derive Pareto snapshot from selected models' ai.json costs: 4: System
    Adjust cost and intelligence targets: 5: User
    Inspect model points and the calculated frontier: 5: User
    Paste a new snapshot or expand the historical image: 4: User
    Expand and read the details table: 5: User
    See release dates beside model names: 4: User
    Click a header to sort: 5: User
    Toggle asc/desc: 5: User
    Click eye/eye-off model button to hide/show in both charts: 5: User
    Review manual +/− filter chips after changing presets: 4: User
    Toggle "Open Weights" to restrict both charts to open models: 5: User
    Show every effort variant's own score/cost in Pareto: 5: User
  section Maintain Pareto snapshot
    Extract each model's score, precise total cost, and index version: 5: Maintainer
    Review cost provenance and precision: 5: Maintainer
    Refresh ai.json rows under one index version: 5: Maintainer
  section Explore Hardware
    See dynamic quant size chart (1/2/4-bit): 4: User
    Sort hardware table (smartest first by default): 4: User
    See missing quants as placeholder: 3: User
    Click model name to open HuggingFace page: 4: User
  section Explore GPU Specs
    See GPU specifications table: 4: User
    Sort GPU table by column: 4: User
    See missing specs as placeholder: 3: User
    Open NVIDIA source pages from chips: 4: User
  section Explore Local Hardware
    See local machines table largest memory first: 4: User
    Sort local hardware table by column: 4: User
    Click machine name to open its source page: 4: User
  section Credit
    See data sources in footer: 3: User
    Open GitHub repository from footer icon link: 3: User
```

## Validation

- `npm test` - `tsc -b` typecheck first, then Vitest, three layers (the
  typecheck gate exists because a test-only type error once passed Vitest
  and broke the deploy build):
  - **Unit tests with fixtures** (`models/__tests__/parse|sort|filter|merge|news.test.ts`):
    domain logic — INV-001 and structural guards (including release-date
    validation), sorting, merges, news parsing.
  - **Data-integrity invariants** (`models/__tests__/data.test.ts`): only
    properties the parser and UI cannot see — cross-file relationships
    (hardware↔AI name matching re-derived
    independently), ordering and uniqueness conventions (ai.json score-desc,
    unique names, unique news URLs, machines VRAM-desc), and value-shape
    invariants (integer 0-100 scores, hex colors, populated past release
    dates). Per-row value assertions were removed as tautological.
  - **Acceptance tests** (`views/__tests__/acceptance.test.tsx` +
    `Dashboard.test.tsx` + `IntelligenceBarChart.test.tsx`): the acceptance
    suite renders the real app with the real embedded JSON and asserts every
    row of every data file appears in its UI listing (decision chart, models
    table incl.
    italic release dates, news feed, hardware, GPU,
    local machines). Dashboard behavior tests (sort interactions, selection,
    toggles, collapse, credits) use small fixtures. The chart label tests
    mock `<BarChart>` and assert props (score bar labels, no-data italic tick
    rules); tests that need real chart SVG (decision chart bars, hardware
    axis cap) instead pin a concrete canvas via `test/pinChartCanvas.ts` on
    top of the ResizeObserver mock in `test/setup.ts`, because jsdom has no
    layout engine and MUI X otherwise draws nothing there.
- `npm run build` - `tsc -b` typecheck + Vite production build.
- Pareto tests (`models/__tests__/pareto.test.ts` and
  `views/__tests__/ParetoChart.test.tsx`) cover snapshot validation, dominance
  and ties, the frontier trail skipping the cheapest (stray) frontier point,
  strict target boundaries, keyboard details, the ai.json-derived
  default snapshot (also pinned against the real data in
  `models/__tests__/data.test.ts`), temporary JSON imports, and the
  historical-image fallback on load failure.
- `go test ./tools/...` - benchtool extraction/insertion unit tests (fixture
  HTML, real-dataset and future-schema lossless round trips, temp-repo data
  writes; no network).

Tests follow Red/Green TDD with concise table-driven cases for the domain
(parse/INV-001, sorting, hardware score merge) and high-value dashboard paths
for rendering, sorting, filtering, placeholders, and credits.
