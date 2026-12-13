---
name: research-ai-models
description: Research and update AI model benchmark data on the dashboard (app/src/data/ai.json Artificial Analysis intelligence scores; app/src/data/decision.json AA Decision Index rows). Use when asked to add a model, refresh scores for a new Artificial Analysis Intelligence Index version, verify a model's provider, open-weight status, release date, or bar color, or extract total Intelligence Index evaluation costs for a Pareto chart.
---

# Research AI Models

The dashboard tracks AI models in `app/src/data/ai.json` (Artificial
Analysis Intelligence Index scores). News coverage of models is a separate
concern handled by the `benchmark-news-lookup` skill.

## Why the meticulous versioning and historical snapshots

The same rationale that makes open weights durable (see
`research-ai-hardware/SKILL.md`) applies to the scores themselves: **a
benchmark score is never a property of the model alone — it is a property
of model × evaluation suite × date.** Each AA index version is a
different ruler, so a number without its ruler and its date is not a
measurement, just a rumor.

When AA revises the index, two things are lost unless they are preserved
deliberately: the old ruler's measurements (who scored what under
v4.3.2), and the ability to tell **methodology change** apart from
**capability change**. A model moving 45 → 19 across a revision did not
get dumber; the exam changed. Without frozen per-version ledgers, that
distinction is unrecoverable and "progress" becomes whatever the latest
page says.

That is why the rules here are strict and deliberate:

- **Frozen, dated, append-only snapshots** (`ai-YYYY-MM-DD.json`,
  `decision-YYYY-MM-DD.json`) are the ledger's durable artifacts, the
  same role weight files play for open models: they let anyone go back
  and re-examine the past instead of trusting a rewritten present. Never
  scrub rows out of them — a snapshot documents what AA measured under
  that version, and deprecated models remain visible in their era.
- **Per-row `aa_version` + never copy a score across versions**: a 20 is
  only a 20 within one ruler. Copying it across versions fabricates a
  measurement that never happened.
- **"Historical" is the control group, not nostalgia.** The version
  toggle answers "what did we know, under which ruler, when?" — the
  precondition for any honest claim of progress. For the calibrated
  cross-ruler comparison itself, use AA's IRT-linked Progress Index
  (the hardware table's Progress column), never raw scores across
  snapshots.

In short: open weights keep the *models* re-testable; frozen versioned
ledgers keep the *measurements* re-readable. You need both to see
progress instead of just change.
## Sources of truth

For score, release-date, and total-cost research, fetch model pages through the
Go tool instead of pulling whole pages into context. For total evaluation
costs, also follow the interpretation rules in the extraction section below.
The tool is its own Go module: run it from `tools/benchtool/`
(`go run . <command>`) — `go run ./tools/benchtool` from the repo root
fails because the repo root has no go.mod.

- `go run . aa-model <slug-or-url> [--json]` prints the model page's
  Intelligence Index score, provider, open-weights status, release date,
  index version, precise total evaluation cost, and cost provenance/precision.
  JSON mode emits numbers and booleans with their native types for easier
  Pareto snapshot authoring. The command exits non-zero when no score is found
  (wrong slug or estimate-only). The total comes from the Comparison Summary
  sentence when present, else from the page's embedded JSON payload
  (`total_cost_source: "embedded_payload"`, full precision — round to cents
  for `cost_usd`; step 3 of the extraction section below documents the
  technique and its manual fallback); null means AA publishes neither.
- `go run . aa-releases` prints every AA leaderboard
  variant's release date as TSV (one fetch; includes deprecated models) for
  filling or checking the `released` field across ai.json.

Artificial Analysis:

- Leaderboard: https://artificialanalysis.ai/leaderboards/models
  - The default view hides superseded models behind "Status: Current";
    switch to All before concluding a model is gone.
  - Scores marked `*` are estimates; the column to use is the Artificial
    Analysis Intelligence Index (no other column goes into `ai.json`).
  - Each model links to a `/models/<slug>` page; record that slug in the
    PR body for the models you touch.
  - Pick the reasoning/max-effort variant consistent with existing naming
    (e.g. "with fallback" maps to the `(max)` suffix).
- Index version articles (e.g. `.../articles/artificial-analysis-intelligence-index-v4-1-1`)
  announce each score revision. When scores are refreshed for a new index
  version, update the footer credit (`sources[0]` in `App.tsx`): both the
  URL and the version number in its label
  (`Artificial Analysis Intelligence Index vX.Y`). Link the announcement
  article when one exists; a regrade without an article (e.g. v5.0.1) links
  to the methodology page, whose version history is the version authority.
  The lead chart's source
  chip intentionally keeps linking to the AA homepage (`intelligenceSource`)
  — only the footer entry changes.

## Maintainer curation vetoes (apply before proposing additions)

A measured score is necessary, not sufficient: the maintainer curates
which measured models enter `ai.json`. Standing vetoes from the 2026-12-12
curation review (PR #92) — apply them to future refreshes and do NOT
re-propose:
- MiniMax new releases (e.g. MiniMax-M4): "Chinese semi-open model that's
  constantly mid". The legacy MiniMax-M3 row stays; no new MiniMax models.
- Meta Muse Ember (all versions): "Meta's fake mid model". Other Muse rows
  (Wonder Full, Spark 1.3) are unaffected. Its AA launch-analysis news
  article was vetoed along with the model.
- StepFun (Step 5, Step 5 Preview): "nobodies that pay to play for
  benchmarking".
- Ling / InclusionAI: "copycat mid".
- Nanbeige and OpenBMB/MiniCPM (2026-12-12 second review): small-open
  "record holder" framing ("best open under 20B / under 4B active") is
  NOT a qualifying reason — a 15 or an 11 is just weak, and obscure labs
  with terrible scores do not belong in the ledger. The small/strong bar
  is set by models the maintainer actually runs locally (Qwen3.8 27B,
  Inkling 2 Mini); a tiny model must clear that usefulness bar, not an
  AA superlative. Their AA launch/superlative articles are vetoed too.
Counter-example: Amazon Ergo was kept by explicit request ("leave it in
just because they should be embarrassed") — a mid score is not itself a
veto when the maintainer wants the record visible. Previously declined
without a standing family veto (re-propose only with a new reason):
Solar Mini (Upstage), ERNIE, JoyAI, JT, Agnes, Mi:dm, Quasar,
Mistral Large 4, LFM3, Beam 1.0, GPT-6.2 Astra (xhigh) variant.

## ai.json contract

Row shape: `{ "model", "intelligence_score", "aa_version", "cost_usd"?,
"provider", "open_weight", "color", "released", "unusable"?,
"unusable_reason"? }`.

- `unusable` (optional boolean) is the maintainer's experiential warning:
  the model fails in real use (instruction drift, follow-up-question
  loops) despite its measured score. Visual-only — struck name, dotted
  score, dashed bar — the row STAYS because AA still measures it; never
  remove or rescore a row over this flag. Maintainer sets it by hand with
  a dated reason in the PR body (first: GPT-6.2 Astra/Sol, 2026-11-27;
  Claude Opus 5, 2026-11-27). The flag is a model-level judgment, so the
  maintainer may backfill it onto that model's rows in the FROZEN snapshot
  files too (done for Sonnet 5 / Opus 5 / Fable 5, 2026-11-28): this is the one
  allowed edit to frozen rows — an annotation only, never touching scores,
  costs, dates, or membership. Optional `unusable_reason` carries the
  model-specific symptom wording for the hover; flagged rows without it
  show the generic warning, never another model's symptoms.
  Related news coverage goes through benchmark-news-lookup separately.
- Benchmarks measure capability, not behavior. A model can benchmaxx its
  way to a high score and still fail real use (drift, blocking questions,
  early stops). A representative sampling of practitioner reports is
  evidence about that behavioral layer, not a contradiction of AA's
  measurement — keep both on the page (score + flag) instead of letting
  either erase the other.

- INV-001: every row requires a provider; the parser throws at load
  otherwise. Missing provider = add one, never omit.
- `aa_version` is required: the Intelligence Index version the score (and
  cost) were measured under, tagged per AA's methodology version history
  (`v5.0.1`, `v5.0`, `v4.3.2`, ...; shape-checked by `MODEL-AA-VERSION`).
  `ai.json` holds the current ledger: newest version block first,
  score-descending within a block. Superseded
  versions live in immutable `ai-YYYY-MM-DD.json` snapshots, concatenated
  at parse time so the dashboard's version toggle can show each snapshot.
  Across those files, keep one row per model **per version**. A model with
  no published measured aggregate under a version has no row for it
  (never copy a score across versions). The footer credit names the newest
  version present. A minor regrade that keeps the same evaluation suite
  (v5.0 → v5.0.1, 2026-11-04) is applied as an in-place retag of the whole
  ledger: AA regrades every measured model, so every row takes the new tag
  and no archive file is created. Composition-changing versions still get
  the full archival treatment below.
- GLM-5.4 was flagged `open_weight: true` by explicit maintainer
  decision (2026-12-12, PR #92) as an open-weights-family designation
  even though the HF files had not shipped (zai-org/GLM-5.4 still 401 at
  that date). Do not auto-revert it; add hardware rows only once real
  GGUF files exist.
- `open_weight` defaults to false; set true only for the curated
  open-weight families: kimi, minimax, deepseek, nemotron, qwen, glm,
  mistral, gemma, gpt-oss, inkling.
- `color` is optional in the type but `ai.json` carries one per row.
  Provider palette (kernel `requirements-v1.md` is the authority;
  `IntelligenceBarChart` has the same fallback map): Anthropic `#cc785c`,
  OpenAI `#1f1f1f`, xAI/Grok `#736cd3`, Z AI `#1c7ff8`, Google `#34A853`,
  DeepSeek `#2243e6`, Moonshot/Kimi `#00B4D8`, NVIDIA `#86b737`,
  Alibaba/Qwen `#F54F35`, Cerebras `#F15929`. Unknown providers fall back
  to the theme gray.
- `released` is the model's release date (`YYYY-MM-DD`) or null; the data
  invariant requires it populated for every row.
- `cost_usd` is optional: the precise total USD Artificial Analysis charges
  to run the Intelligence Index on the model, read from the same model page
  under the same index version as the score. Omit the key when AA publishes
  no precise total (or a $0 total, which the Pareto log axis cannot plot).
  The parser rejects zero, negative, and non-numeric values (`MODEL-COST`).
  Costed rows feed the Pareto chart's default snapshot
  (`paretoSnapshotFromModels` in `app/src/models/pareto.ts`).
- Naming: effort suffix in parentheses — `(max)`, `(xhigh)`, `(high)`;
  dated variants keep their date slug (`DeepSeek V4 Pro 0813 (max)`).
  `hardware.json` joins `ai.json` rows via `modelMatchKey` (lowercases,
  strips `(...)` suffixes and the word `preview`); a rename that breaks
  the join fails `data.test.ts`. The join uses the newest version's block
  only — a hardware row carries a single intelligence score.
- Keep `ai.json` sorted by `intelligence_score` descending (ties keep file
  order). `ai-add` supports version-block ordering, but the current ledger
  must contain only the current version; keep older blocks in their archives.

## Update procedures

Add a model:

1. Run `go run . aa-model <slug>` (from `tools/benchtool/`) for the score,
   provider, open-weights status, and release date; confirm the variant
   matches the naming convention.
2. Insert the row with
   `go run . ai-add "<model>" <score> "<provider>" --aa-version=<vX.Y> [--open-weight] [--color=#hex] --released=<YYYY-MM-DD> [--cost=USD]`.
   The tool keeps the version blocks newest-first and score-descending within
   each block, rejects duplicate (model, version) pairs, and applies
   the provider palette automatically (`--color` only for providers missing
   from the palette). `--aa-version` is required — take it from the
   `benchmark_version` that `aa-model --json` reports for the page. Every
   row must carry its verified release date
   (a data invariant enforced by the test suite); use the date from step 1,
   or `aa-releases` when filling dates in bulk. Pass `--cost=` with the
   precise total from step 1 when the model page publishes one.
3. No test edits are needed for the new row: the acceptance suite
   (`app/src/views/__tests__/acceptance.test.tsx`) renders the real data
   through the UI and checks every JSON row appears in its listing, and
   `data.test.ts` holds only cross-file invariants (unique names, score
   order, color presence, release dates populated).

Refresh scores for a new Intelligence Index version. Two shapes:

- **Composition-changing version** (new/removed evaluations or weights,
  e.g. v4.3.2 → v5.0): each superseded version moves into its own immutable
  `app/src/data/ai-YYYY-MM-DD.json` snapshot file, so `app/src/data/ai.json`
  holds only the new ledger. Follow the procedure below.
- **Minor regrade of the same suite** (e.g. v5.0 → v5.0.1, CritPt v2
  robustness fixes, 2026-11-04; v5.0.1 → v5.0.2, 2026-11-27, where Neon
  61→62, Argon 50→51, Kimi K3.1 Pro 46→47, Inkling 12→13, DS V4.1 Flash
  33→32, Qwen3.8-Flash-Next 29→28): an in-place retag of the whole ledger — no
  archive file. AA regrades every measured model, so every kept row takes
  the new tag; never leave rows at the old tag (the version toggle would
  split one methodology into two blocks). Re-verify every row against its
  model page under the new version: scores usually hold at integer
  precision, but a regrade can move a total cost without moving the
  displayed score (v5.0.1 moved Gemini 4 Argon $3,051.42 → $7,620.22 and
  Claude Fable 5.1 $13,265.77 → $13,326.78 with scores unchanged). Steps 1,
  3, and 6 below still apply (step 3's insertion list is just the newly
  measured additions the maintainer selects).

Full-refresh procedure:

1. Fetch the leaderboard (Status: All) and the version article; confirm the
   new tag (e.g. `v5.0`) from AA's methodology version history and from the
   `benchmark_version` field of `aa-model --json` on a few model pages.
2. Archive the superseded version's rows from `app/src/data/ai.json` into
   `app/src/data/ai-YYYY-MM-DD.json` (dated by that snapshot's last capture
   date) and wire the new backfill file into `app/src/App.tsx`,
   `app/src/models/__tests__/data.test.ts`,
   `app/src/views/__tests__/acceptance.test.tsx`, `architecture.md`, and
   `README.md`.
3. For every model with a published measured aggregate under the new version,
   insert its row into `app/src/data/ai.json`: `ai-add "<model>" <new-score> "<provider>"
   --aa-version=<vX.Y> [--cost=...]`. Refresh costs at the same time — a
   cost pairs with the score of the same version. A current page's version
   heading alone is not proof an older model has a new score: corroborate
   the exact variant in the current index's full public model data with
   non-null `intelligenceIndex` (the `intelligenceIndexIsEstimated` flag was
   dropped from the payload in the 2026-11-04 v5.0.1 revision — before it,
   also require `intelligenceIndexIsEstimated: false`).
   A 404 on a previously working model slug usually means AA RENAMED the
   page, not dropped the model: under v5.0.2 `qwen3-8-max-0902` →
   `qwen3-8-max`, `deepseek-v4-pro-0813` → `deepseek-v4-pro`,
   `nemotron-3-ultra` → `nvidia-nemotron-3-ultra-550b-a55b`. Corroborate
   the rename by release date and score before swapping slugs.
4. Models without that aggregate keep only their old rows in the dated
   snapshot file (no row in `ai.json`). Never copy an old score into the
   new version. A per-model old/new table documents a methodology change,
   not a change in the model's capability on a constant scale.
5. For leaderboard-missing models: check Status first, then ask the user
   keep-vs-remove for each — never silently delete rows that
   `hardware.json` or news still reference.
6. Bump `PARETO_SNAPSHOT_AA_VERSION`, `PARETO_SNAPSHOT_VERSION`, and
   `PARETO_SNAPSHOT_DATE` in `app/src/models/pareto.ts`, update the footer
   article URL and label in `App.tsx` (`sources[0]` only) to the new
   version, and the version mention in `architecture.md`.

## Extract total Intelligence Index evaluation costs

The target metric is **Cost to Run Artificial Analysis Intelligence Index**:
USD to run all evaluations in the index. It is not input/output pricing per
million tokens, a blended token price, or the weighted **Cost per Intelligence
Index task**. Do not derive the total by multiplying the latter by a task
count; that metric uses evaluation weights.

1. Run `go run . aa-model <slug-or-url> --json` from `tools/benchtool/`.
   It extracts the requested model's own precise Comparison Summary total and
   index version without scraping the comparison chart. Open the requested AA
   `/models/<slug>` page when the command reports a missing field. Its charts contain
   other models too: the page slug is not the identity of every plotted point.
   Confirm the exact model, reasoning/effort variant, and provider (INV-001).
2. For a single model, prefer its own page's **Comparison Summary**: it can
   expose a precise total in the sentence describing the cost to evaluate the
   model on the Intelligence Index, even when chart values are absent from
   text extraction. Read only the relevant summary and index-version text.
3. When the summary reports only a cost per task (observed for effort-variant
   pages such as `(xhigh)`), the precise total is still embedded in the model
   page's HTML payload. `aa-model` extracts it automatically
   (`total_cost_source: "embedded_payload"`); the manual path — for verifying
   the tool or working around markup drift — is: fetch the page
   (`curl -sSL https://artificialanalysis.ai/models/<slug>`) and search the
   escape-encoded JSON for `intelligenceIndexCost\":{\"total\":<number>`.
   The payload carries a whole comparison set, not just the page's model, so
   attribution matters: anchor on the `\"currentModel\":{...}` block (the
   page's own model — its `\"slug\"` matches the page slug) and take the
   first total inside it. Do NOT trust the nearest preceding `\"slug\"` or
   `\"name\"`: nested effort/release objects carry their own slug keys
   between the model's slug and its cost (verified 2026-09-27: the naive
   rule attributes `gpt-6-sol-xhigh`'s total 865.480644… to `gpt-6-sol`).
   As a cross-check, find a model whose total you already trust in the same
   payload (`gpt-6-sol`'s known $1,550.08). Keep the full precision in
   research notes; `cost_usd` gets the cent-rounded value (→ `$865.48`).
   Comparison/leaderboard URLs do not embed this per-model block — use the
   model's own page.
4. For chart inspection, go to **Cost**, then **Intelligence Index Total Cost**
   for the stacked bar chart, or **Intelligence Index vs. Total Cost** for the
   Pareto chart. Confirm the title/axis says total cost, not cost per task.
   Use the table toggle if available, otherwise hover the exact bar or point
   in a rendered browser. Check model selections and Model Comparison versus
   API Provider Benchmarks; endpoint-specific runs must retain that identity.
5. Prefer a precise displayed total (summary, table, Pareto tooltip, or an
   authorized export) over rounded bar labels. Preserve USD decimals; do not
   estimate from bar height or the logarithmic x-axis. If only a rounded
   value is available, label it rounded rather than inventing cents. If a
   download requires paid access, use public displayed values or ask for the
   user's export; do not bypass the gate.
6. Capture source URL, retrieval date, index version, exact variant/provider,
   intelligence score, total USD cost, and whether the value is rounded.
   Pair scores and costs from the same index version/snapshot; never silently
   combine current costs with older `ai.json` scores. If the version or total
   is unavailable, report that gap rather than assume it.

Verified examples on 2026-09-13 (page text identified index v4.3; these are
dated examples, not constants to reuse without checking):

- [GLM-5.3-Flash](https://artificialanalysis.ai/models/glm-5-3-flash):
  Z AI, intelligence 42, total **$280.28**. The user-supplied screenshots
  show $280.28 in the Pareto tooltip and **$280** in the bar tooltip.
- [Gemini 3.5 Flash-Lite](https://artificialanalysis.ai/models/gemini-3-5-flash-lite):
  Google, intelligence 23, total **$266.94**, displayed as $267 in the
  supplied bar-chart screenshot. Its $0.12 cost per task is a different metric.

The GLM screenshot's component labels (Output $15, Reasoning $76, Cache Write
$22, Cache Read $164, Non-Cache Input $4) sum to $281 because the components
are independently rounded. Keep the authoritative $280.28 total; do not
replace it with the sum of rounded components. Capture component costs only
when requested and preserve their original labels and precision.

For a requested data update, record the verified total on the model's
`ai.json` row as `cost_usd` (the contract above); the Pareto chart's default
snapshot derives automatically from costed rows in the pinned version block.
When a refresh re-snapshots scores under a new index version, bump
`PARETO_SNAPSHOT_AA_VERSION`, `PARETO_SNAPSHOT_VERSION`, and
`PARETO_SNAPSHOT_DATE` in `app/src/models/pareto.ts` to the new version tag,
version article, and
the retrieval date. Keep provenance (source URL, retrieval date, precision)
in the PR body or accompanying research notes. A skill-only request does not
authorize changing benchmark data.

## Decision Index (decision.json)

`app/src/data/decision.json` tracks AA's Decision Index (a separate index
from the Intelligence Index, with its own conventions):

- Data source is the evaluations page
  (`https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index`),
  not `/models/<slug>` pages — `benchtool aa-model` is Intelligence Index
  only. When readable page text omits values, fetch the public HTML (e.g.
  `agent-browser read <url> --raw`). Decode the JSON argument of each
  `self.__next_f.push(...)` script, join its string chunks, then parse the
  bounded `contestants` array. Do not use nearby-name
  regexes or global quote replacement to attribute nested objects.
  Contestants carry `slug`, `kind`, `indexScore` (float), `creatorName`,
  and `creatorColor`.
- **The row set is the page's default decision-model chart selection**,
  not the full payload: contestants with `kind: decisionModel` flagged
  `isDefault: true` (the payload's `defaultSlugs` array was replaced by
  this per-contestant flag in early November 2026). Some default
  contestants are language-model
  baselines, while the default "Include language models" switch is off.
  The payload also retains unselected decision models (2026-11-04:
  Jev 1.13, Decider v1.1 27B, Drex 1.5, Clef-Flash). The maintainer may
  additionally exclude AA-default variants that add noise: dominated
  cheap/fast variants in a class that is already cheap and fast (v1.0:
  Decider Flash v1.2, Drex 2.0; v2.1: Decider Flash v1.3, Drex 2.0).
  Cross-check the rendered legend when available and list every exclusion
  in the file's `note` and the PR body.
- Scores: payload floats, AA displays rounded integers ("Jev 1.13 leads
  with 58" = indexScore 57.50). Store the integer using JavaScript
  `Math.round` semantics, not banker's rounding. Cross-check current chart
  labels; launch prose may describe an older selection.
- Colors: every row carries one, decided at data-entry time — no
  runtime recoloring. When the provider already exists in `ai.json`, reuse
  that row's color so one company shows one color across both charts (e.g.
  OpenAI is `#1f1f1f` in both files). Otherwise store AA's `creatorColor`;
  when AA ships a shared placeholder (2026-11-04: four creators at
  `#000000`), substitute the vendor's own brand color from its website and
  record the substitution in the file's `note` and the PR body (precedent:
  the 2026-11-14 brand-color reseed of Liquid AI, Subquadratic, Nace.AI,
  and Fastino).
- Verify `aa_version` against the explicit **Version History** at
  `https://artificialanalysis.ai/methodology/decision-index` (v2.1 as of
  2026-11-18). Score movement or a changed selection alone does not prove
  a methodology revision. Point the file's `methodology` metadata there;
  the dashboard's Source link remains the launch article. Every row carries
  a per-row `aa_version` tag (shape-checked by `MODEL-AA-VERSION`). When
  the index version changes, archive the outgoing version's rows into
  `app/src/data/decision-YYYY-MM-DD.json` (dated by that version's
  `captured` date, per-row tags added at archival), refresh
  `decision.json` to hold only the new version, and wire the new snapshot
  into `app/src/App.tsx`, `app/src/models/__tests__/data.test.ts`,
  `app/src/views/__tests__/acceptance.test.tsx`, and `architecture.md` —
  the Decision Models Details summary's version selector then offers both
  versions (precedent: the 2026-11-18 v1.0 → v2.1 refresh).
- Superseded model versions persist in the payload unselected (observed:
  Jev 1.13 stayed at 57.50 when Jev 1.14 shipped at 57.07). Mirror AA's
  default legend: when AA unselects the predecessor, drop it from the file
  and record the swap in the file's `note` field and the PR body.
- AA publishes cost per 1M decision tasks and median time per task. These
  are not total Intelligence Index evaluation costs. Our Decision chart
  remains score-only, with `italicsForMissingCost={false}`; never copy
  those task prices into `cost_usd` or invent total costs.
- File metadata (`source`, `methodology`, `aa_version`, `captured`, `note`)
  rides at the top of the JSON; bump `captured` on every refresh. Rows are
  validated and sorted score-descending by `parseDecisionEntries`; the
  acceptance suite renders the file and expects one labeled bar per row.

## Historical baselines after an Intelligence Index revision

- Default chart selection is not score coverage. `initialModels` may hold
  only the selected defaults, while selector catalogs include models with
  no current score. Check the fully loaded public chart data or public
  export, matching the exact variant slug; require a non-null measured
  `intelligenceIndex` before adding a current-version row.
- AA's **Progress Index v1** at `https://artificialanalysis.ai/trends` is
  intended for long-run comparisons, including older open weights.
  Its methodology (`https://artificialanalysis.ai/methodology/progress-index`)
  links models through overlapping evaluations using item response theory.
  It does not require every old model to run the entire current suite.
- Progress data's `score` is a different metric from `intelligenceIndex`.
  Never put Progress values in `ai.json`, rescale them into v5 scores, or
  treat a null v5 aggregate as zero. Preserve version-specific archives.
  Highest-scoring effort variants represent releases on Progress charts.
- The 2026-10-29 findings and verified baseline table are recorded in
  `docs/aa-historical-baselines-2026-10-29.md`. That research does not
  authorize adding every variant or a new chart.

## Validation and PR workflow

- From `app/`, run `npm test` (typecheck + vitest) and `npm run build`.
  No task is complete with failing tests.
- `architecture.md` documents data conventions (index version tracked);
  update it when conventions change — the kernel requires
  double-checking it.
- Branch off the latest `main`, commit with a short lowercase prefix
  matching repo history (`feat:`, `tweak:`, `fix:`, `data:`), push, and
  open the PR with `gh pr create --base main`. Include the
  `Co-authored-by: factory-droid[bot] <138933559+factory-droid[bot]@users.noreply.github.com>`
  trailer.
- Push auth: reuse the authenticated `gh` session via
  `git config credential.helper "!gh auth git-credential"` (or a one-off
  `git -c credential.helper='!gh auth git-credential' push`). Use the
  environment's configured Git identity; if it is missing, stop and report
  the configuration failure rather than setting or overriding it.
- The PR body lists sources used and an old → new table for every changed
  score, plus anything deliberately left unchanged.

## Repo guardrails

- `/KERNEL/` is immutable and human-authored; never edit it, and the
  kernel wins any conflict with derived files.
- Keep business logic in `app/src/models/`; views stay dumb.
- The Pareto frontier image's relative `images/...` URL is intentional and
  works (the deployed host injects `<base href="/benchmarks/">`); do not
  "fix" it — see `architecture.md`.
