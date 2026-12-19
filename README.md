# benchmarks
Benchmarks of interesting things

<https://feneky.com/benchmarks>

## Developer setup

Install and validate the dashboard from `app/`:

```sh
npm install
npm test
npm run build
```

The benchmark research CLI is a separate Go module:

```sh
cd tools/benchtool
go test ./...
go run . aa-model glm-5-3-flash
go run . aa-model gemini-3-5-flash-lite --json
```

`aa-model` reports score, provider, open-weight status, release date, benchmark
version, and the precise total USD cost from the model's Comparison Summary.
The JSON form keeps score/cost numeric and open-weight status boolean; a missing
published total is `null`. It does not scrape the multi-model comparison chart.


# Intelligence Index versions

`app/src/data/ai.json` keeps only the current Artificial Analysis Intelligence Index version (`aa_version`).
The methodology revisions never erase the previous snapshot. The Model Details section sits directly below the chart,
and the version toggle in its summary swaps both the chart and the table between versions.
Switching versions resets the table/chart selection to the shown snapshot's models.
Within a version, **Open Weights** and provider buttons define the preset selection.
The eye/eye-off model-name buttons add explicit row overrides, listed as `+ Model`
and `− Model` chips in the filter area. Later preset changes preserve those
manual includes and excludes in both Intelligence and Pareto; switching versions
clears them.

The v5.0.2, v4.3.2, v4.2, v4.1.1, v4.0.2, and v3.0 snapshots live in
`app/src/data/ai-2026-12-16.json`, `app/src/data/ai-2026-10-27.json`, `app/src/data/ai-2026-09-04.json`, `app/src/data/ai-2026-08-11.json`, `app/src/data/ai-2026-02-19.json`, and `app/src/data/ai-2025-12-30.json`, which the app concatenates with `ai.json`.

The captured v4.1.1, v4.0.2, and v3.0 charts also live in the collapsed "Historical Artificial Analysis Intelligence charts" expander below Model Details,
each block crediting its version's archived methodology page.
When a historical version (v4.1.1, v4.0.2, or v3.0) is selected, a "Scores and costs predate the current index version" link below the chart opens that expander.

Hardware tables always show the newest version's scores.
A model that was never re-measured under a version simply has no row in that block.

For long-run comparisons, AA now publishes a separate Progress Index.
See [verified historical baselines and v5 coverage](docs/aa-historical-baselines-2026-10-29.md);
Progress scores must not be mixed with Intelligence Index scores.

## Historical Data

**V4.1.1**

https://web.archive.org/web/20260811173412/https://artificialanalysis.ai/methodology/intelligence-benchmarking

As of 2026-08-11

**V4.0.2**

https://web.archive.org/web/20260217215328/https://artificialanalysis.ai/methodology/intelligence-benchmarking

As of 2026-02-19

**V3**

https://web.archive.org/web/20251229181306/https://artificialanalysis.ai/methodology/intelligence-benchmarking

As of 2025-12-30

https://web.archive.org/web/20251230102900/https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index?models=gpt-oss-120b%2Cgpt-5-2%2Cgpt-oss-20b%2Cgpt-5-1%2Cgpt-5-1-codex%2Cgemini-3-pro%2Cgemini-3-flash-reasoning%2Cclaude-4-5-sonnet-thinking%2Cclaude-opus-4-5-thinking%2Cclaude-4-5-haiku-reasoning%2Cmistral-large-3%2Cdeepseek-r1%2Cdeepseek-v3-2-reasoning%2Cgrok-4%2Cminimax-m2-1%2Cnvidia-nemotron-3-nano-30b-a3b-reasoning%2Ckimi-k2-thinking%2Cglm-4-7%2Cqwen3-235b-a22b-instruct-2507-reasoning


# Pareto chart data

The published chart is derived from the selected Intelligence models in the
active version, keeping only rows carrying a `cost_usd` field. It therefore
shows real measured data from a single Artificial Analysis Intelligence Index
version (currently v5.0.2). Manual model toggles, **Open Weights**, and provider
filters update both charts and recalculate the Pareto frontier within the
selection. **Show all effort levels** additionally plots every effort variant of
the selected model families within that same provider and index version. Each
variant uses its own score and total cost, variants without a cost stay
unplotted, and this Pareto-only expansion does not change Intelligence row
selection. The toggle is off by default.

`app/src/data/pareto.json` keeps a fictional, clearly labeled sample purely as
the paste-format example behind the section's download link. The full format and
the refresh procedure are documented in
[docs/pareto-data.md](docs/pareto-data.md).

- For a temporary preview, expand **Load chart data**, paste the snapshot JSON,
  and click **Apply JSON**. Data stays in page memory and is cleared on refresh.
  **Reload published data** restores the snapshot for the current version and
  Intelligence selection and effort mode. Until then, the pasted preview
  overrides selection and effort-toggle changes.
- For a persistent update, refresh the `cost_usd` values in `ai.json`
  (`benchtool aa-model <slug> --json` extracts them) and deploy normally.

## Reading the chart

The green region is `cost_usd < cost target` and `intelligence > score target`.
Points exactly on a threshold do not count toward the target. The frontier is
computed independently: a point is excluded if another costs no more and scores
no lower, with at least one strict improvement. Equal tradeoffs remain eligible.
The dotted connecting line is a visual guide, not an interpolation of available
models or a prediction. The frontier covers the current dataset's points only;
for published data, it follows the main dashboard's model selection.

The historical PNG remains available in the reference panel. Its date and
scores can differ from the interactive snapshot.



