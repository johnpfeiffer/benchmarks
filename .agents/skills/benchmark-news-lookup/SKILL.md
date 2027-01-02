---
name: benchmark-news-lookup
description: Find, vet, and add credible benchmark news articles to the Hand Picked News feed (app/src/data/news.json). Use when asked to look up news or coverage of an AI model release or benchmark result, when deciding whether an article is credible enough for the feed (independent benchmarks and technical breakdowns over vendor marketing), when resolving an article's true published date or canonical URL, or when adding a news link to the benchmarks dashboard.
---

# Benchmark News Lookup

The Hand Picked News feed curates benchmark- and fact-focused coverage of AI
models. Data maintenance is separate: Intelligence rows belong to
`research-ai-models`, Decision Index rows to `research-decision-index`,
and a launch-analysis inclusion here never implies a data-row inclusion
(or vice versa). Vendor announcements are marketing-adjacent, so prefer independent
evaluators and technical breakdowns. Skip political angles and baseless AGI or
cyber speculation.

## What qualifies

Tier 1, independent benchmarkers and technical analysis (strongly preferred):

- Artificial Analysis (`artificialanalysis.ai` articles and model pages): independent Intelligence Index evals
- CodeRabbit blog (`coderabbit.ai/blog`): independent AI code-review benchmarks,
  but vet each post for substance first — the 2026-11-19 GPT-6.2 Sol/Astra
  review was rejected by the maintainer as AI-generated slop (2026-11-20)
- Semgrep blog (`semgrep.dev/blog`): independent security benchmark runs
- Fireworks blog (`fireworks.ai/blog`): inference-provider technical write-ups
- Hugging Face blog (`huggingface.co/blog`): open-weights technical breakdowns
- Interconnects (`interconnects.ai`, Nathan Lambert): technical training/analysis deep dives
- METR (`metr.org/blog`): independent capability evals

Positive selection signals:

- A unique technical take that explains where capabilities change, not just
  who won. Deep-task, long-context, and context-rot analysis is valuable
  when it separates simple retrieval from chained reasoning and shows both
  new capabilities and remaining failures.
- Comparisons across both time and current leaders: predecessor results
  show improvement over time, while current leading models and strong
  reference systems establish the frontier. Older models in this kind of
  longitudinal design are not obsolete-baseline cherry-picking when full
  results, current comparators, and limitations are visible.
- Maintainer-selected example (2027-01-01): [Mastra's Jev 1.16 and Gemini
  Decision 2 analysis](https://mastra.ai/research/decision-models-pareto-frontier)
  uses eight task sets and 1,100 questions to examine deeper chained tasks
  and context rot, measures the new models' gains over earlier decision
  models, and compares them with leading decision and LLM references. Full
  accuracy, cost, and latency tables plus explicit one-run and small-sample
  limitations make the claims inspectable.

Tier 2, vendor primary sources, only after critical vetting:

- Judge a vendor's own piece on its substance, not its logo. A launch post
  with few facts and a cherry-picked benchmark selection is marketing, not
  evidence — skip it even when it contains some tables. Precedent: the
  blog.google Gemini 3.8 Flash launch post was vetted and dropped for
  exactly this.
- A vendor piece qualifies only when it carries full benchmark tables with
  real methodology and numbers (e.g. `thinkingmachines.ai`, `z.ai/blog`).
  Exception: Anthropic and OpenAI pieces never qualify (see Avoid).
- Established press with genuine technical depth (e.g. `theregister.com`,
  whose model coverage links the vendor's technical report and walks
  through the architectural innovations — its DeepSeek V4.1 Flash piece
  explains the CED architecture and N-gram memory module off the linked
  report, not just the launch claims).
- In every case, prefer thorough third-party analysis with technical
  details and honest pros and cons over a vendor's own account.

Avoid:

- Anthropic (`anthropic.com`) and OpenAI (`openai.com`) articles, always.
  Both orgs are heading for IPOs and their posts carry marketing incentives
  over real substance; no benchmark table or methodology disclosure
  overrides this (maintainer rule, 2026-09-24)
- SEO aggregators and content farms that re-litigate vendor-reported numbers without independent testing
- Cherry-picked comparisons against obsolete models. Reject articles that
  use older baselines or saturated benchmarks to imply frontier parity,
  isolate one benchmark win without showing current leading models, or
  rely on linked result tables filled with outdated or obsolete entries.
  First-hand measurements do not make misleading comparator selection
  acceptable (maintainer rule, 2027-01-01). Specifically skip Fireworks'
  [Kimi K3.2 Flash article](https://fireworks.ai/blog/kimi-k3-2-flash-fireworks):
  it mostly compared K3.2 Flash with older K3 rather than K3.1 Pro, used
  the saturated DeepSWE benchmark, and highlighted one win over Gemini 4
  Carbon without a table of current leading models; its linked Harvey LAB
  table also contained many outdated and obsolete models. This is not a
  Fireworks-wide veto and does not affect the Kimi K3.2 Flash data row.
- Political or geopolitical angles, and AGI or cyber hype without data behind it

Prefer omission over guessing. When an article's credibility is borderline,
leave it out of `news.json` and list it in the PR body as a candidate for
human veto instead of silently adding it. The maintainer's bar for vendor
pieces is high: even Xiaomi's unusually substantive MiMo-V2.6 launch post
(full RL training detail, honest gaps) was removed in review as too
vendor-adjacent (2026-09-24).

Maintainer-selected exception (2026-12-22): the HWBusters Claude Opus 5.6 /
Sonnet 5.6 review was approved for its thorough measurements despite
writing-style concerns. This approves that article, not HWBusters posts
in general. Use the explicitly selected [page 7 summary and verdict](https://hwbusters.com/systems/claude-opus-5-6-sonnet-5-6-benchmarks-vs-gpt-6-3-gemini-local-ai/7/).

## Declined is not vetoed; practitioner consensus is evidence

Two learnings from the GPT-6.2 Astra/Sol backlash coverage (2026-11):

- **A declined candidate is a verdict for that moment, not a permanent
  ban.** VentureBeat's 2026-11-17 "'Essentially unusable'..." piece was
  vetted and declined at launch as "too much, too subjective". When the
  maintainer later hit the same failures himself, he re-read it as a
  representative sampling and added it (2026-11-27). Record
  vetted-but-declined candidates with their reasons and revisit them when
  the story changes — but permanent vetoes (CodeRabbit's AI-slop review,
  content farms/aggregators like gptunnel or mean.ceo, vendor marketing,
  anthropic.com/openai.com) still stand.
- **Speed + consumer-hardware fit alone is not news.** The AA Inkling 2
  Mini launch analysis was added 2026-12-12 and removed on review the same
  day: "not really news that they created a very fast dumb model" — a low
  score limits it to trivial work, and running on more consumer hardware
  does not change that. Speed/size stories need a capability story too.
  The model's data rows (ledger + hardware) are unaffected; this is a
  feed-curation rule, not a model veto.
- **A model veto at review also vetoes its launch-analysis entry.**
  The AA Muse Ember 1.1 analysis (2026-12-08) was added then removed the
  same day when the maintainer vetoed the model ("Meta's fake mid model"):
  when a model is struck from a curation PR, strike its news coverage too.
  SubQ Savant and its launch analysis were likewise rejected on 2026-12-22
  as a niche entrant without compelling value over stronger open-weight
  alternatives (see `research-ai-models` for the scope). Existing SubQ Snap
  coverage and Decision rows are unaffected.
- **A representative sampling of credible practitioners is substance, not
  subjectivity.** Failure coverage qualifies when it names specific,
  reproducible behavioral symptoms (blocking follow-up questions, early
  stops, instruction drift) from multiple named testers with track
  records, ideally with concrete examples or cost-of-finished-work
  analysis. A model can be benchmaxxed and still be unusable in practice;
  that divergence IS the news. Independent first-hand measurements also
  qualify: Simon Willison's Sonnet 5 tokenizer counts (2026-06-30, ~1.4x
  tokens on English text = effectively a 30% price increase at unchanged
  list prices) back the token-bloat ('claudese') unusable flag. By contrast, a single vibes-y rant or an
  AI-digested roundup (e.g. an "IT News AI" byline) is not enough on its
  own — prefer the primary practitioner's full account over syndicated
  summaries of it.
## Lookup procedure

1. Search per trusted outlet: `"<Model Name>" site:artificialanalysis.ai`,
   `site:coderabbit.ai`, `site:semgrep.dev`, `site:fireworks.ai`,
   `site:huggingface.co/blog`, `site:interconnects.ai`, `site:metr.org`.
   Then run one broad `"<Model Name>" benchmark` search to catch anything new.
2. Run `go run ./tools/benchtool fetch-meta <url>` for each candidate
   instead of fetching whole pages into context: it prints the title,
   canonical URL, final URL after redirects, and every date signal (URL
   path, JSON-LD, `article:published_time`, `<time>`, visible-date
   candidates). Only full-fetch a page when fetch-meta leaves the credibility
   or date genuinely undecidable.
3. Resolve the published date (next section) and the canonical URL.
4. Dedupe against `app/src/data/news.json` (`benchtool news-add` also
   hard-fails on duplicate URLs), and list any skipped duplicates in the PR
   body.

## Canonical URL rules

- Use the original outlet's URL, not a syndication or aggregator copy
  (e.g. not the Yahoo republish of another site's article), and strip
  tracking parameters.
- An explicitly selected section or paginated subpage takes precedence
  over root canonical metadata. Preserve the maintainer's landing URL
  (precedent: the HWBusters page 7 verdict above), not the article root.
- Verify the live page actually serves the article. A 403 or Cloudflare
  challenge means bot-blocked, not defunct; the original URL stays canonical
  (retry with a browser user-agent to confirm content). On a real 404,
  web-search the article title for a moved canonical on the same site before
  giving up; publishers re-slug posts.

## Resolve the published date

The feed needs the original publication date, and dates here have needed
correction before (see the Gemini Flash date comment in `data.test.ts`), so
record the date source in the PR body.

Resolution order, cheapest first (fetch-meta prints all of these signals):

1. URL path (`/2026/08/14/`, or a `/2026/08/` month prefix confirmed against
   the page).
2. Page metadata: JSON-LD `"datePublished"`, `article:published_time`,
   `<time datetime="...">`.
3. The visible byline date next to the title.
4. Web-search snippets for the exact article title.

Trust pitfalls:

- Conflicting fields on one page are common (a `datePublished` vs an
  update-stamped `article:published_time`). The value that agrees with the
  visible byline wins; document the conflict in the PR body.
- Related-posts sidebars and page chrome pollute visible-date scans;
  fetch-meta lists every visible date candidate on the page, and only the
  one adjacent to the article's own title or byline counts.
- Beware CMS restamps: an "updated" or migration date is not the publication
  date.

No precision fallback exists here: `news.json` requires a real ISO calendar
date (`parse.ts` enforces `YYYY-MM-DD`). If the exact day stays unverifiable,
do not guess; omit the entry and flag it in the PR body.

## Adding an entry

- Add entries with `go run ./tools/benchtool news-add <url> <YYYY-MM-DD>`
  (run from anywhere in the repo): it validates the http(s) URL and strict
  ISO calendar date, hard-fails on duplicate URLs, and inserts the entry so
  the file stays ordered newest first.
- Entries are `{ "url": "https://…", "date": "YYYY-MM-DD" }`.
- Validation contract (`app/src/models/parse.ts`): http(s) URLs only, strict
  ISO real calendar dates — the tool mirrors it, and `npm test` remains the
  final gate. The parser re-sorts newest first, so file order is convention,
  not correctness.
- No test edits are needed for a new entry: the acceptance suite
  (`app/src/views/__tests__/acceptance.test.tsx`) renders news.json through
  the UI and checks every entry appears as a dated link, and `data.test.ts`
  holds the uniqueness invariant.
- From `app/`, run `npm test` and `npm run build` (typecheck + production
  build). No task is complete with failing tests.
- Update `architecture.md` only if structure or behavior changed; data-only
  additions usually do not require it.
- If adding a link surfaces pre-existing anomalies (bad dates, duplicate
  URLs), surface them in the PR body and fix them in a separate commit, so
  they are easy to review or drop.

## PR workflow

- Branch off the latest `main`, commit with a short lowercase message
  (matching repo history, e.g. `news: add ...`), push, and open the PR with
  `gh pr create --base main`.
- Push auth: reuse the authenticated `gh` session via
  `git config credential.helper "!gh auth git-credential"` (or a one-off
  `git -c credential.helper='!gh auth git-credential' push`), and set a
  repo-local `user.name`/`user.email` if git has no identity.
- The PR body should list added links with their resolved published dates and
  the evidence for each date, plus any omitted candidates and duplicates.

## Repo guardrails

- `/KERNEL/` is immutable and human-authored; never edit it, and the kernel
  wins any conflict with derived files.
- Keep business logic in `app/src/models/`; views stay dumb.
- The Pareto frontier image's relative `images/...` URL is intentional and
  works (the deployed host injects `<base href="/benchmarks/">`); do not
  "fix" it — see `architecture.md`.
