import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import App from '../../App'
import {
  parseDecisionEntries,
  parseModelEntries,
  parseNewsEntries,
  parseHardwareEntries,
  parseProgressEntries,
  parseGpuEntries,
  parseMachineEntries,
  mergeHardwareIntelligence,
  mergeHardwareProgress,
  aaVersionsDesc,
  filterByAAVersion,
} from '../../models'
import { rawIntelligenceWithHistory } from '../../data/intelligenceSnapshots'
import rawNewsData from '../../data/news.json'
import rawDecisionData from '../../data/decision.json'
import rawDecisionV10Data from '../../data/decision-2026-11-04.json'
import rawHardwareData from '../../data/hardware.json'
import rawProgressData from '../../data/progress.json'
import rawGpuData from '../../data/gpu.json'
import rawMachineData from '../../data/machines.json'
import { pinChartCanvas } from '../../test/pinChartCanvas'

/**
 * Acceptance suite: renders the real app with the real embedded JSON and
 * checks that every data row appears in the corresponding UI listing. This
 * replaces the old per-row value assertions in data.test.ts — the question
 * that matters is not "does the parser return what the file says" (a
 * tautology) but "does the user actually see every row of the data".
 */
// Same shared current+archive list App.tsx parses (no mirrored
// concatenation to drift when a new archive lands).
const intelligence = parseModelEntries(rawIntelligenceWithHistory)
const news = parseNewsEntries(rawNewsData)
const decision = parseDecisionEntries(rawDecisionData.rows)
const decisionV10 = parseDecisionEntries(rawDecisionV10Data.rows)
// Mirror App.tsx: the dashboard shows one index version at a time (newest by
// default), and hardware scores always merge from the newest version's block.
const latestVersion = aaVersionsDesc(intelligence)[0]
const latestIntelligence = filterByAAVersion(intelligence, latestVersion)
const hardware = mergeHardwareProgress(
  mergeHardwareIntelligence(parseHardwareEntries(rawHardwareData), latestIntelligence),
  parseProgressEntries(rawProgressData),
)
const gpu = parseGpuEntries(rawGpuData)
const machines = parseMachineEntries(rawMachineData)

function modelRow(table: HTMLElement, model: string): HTMLElement {
  const toggle = within(table).getByRole('button', { name: model })
  const row = toggle.closest('tr')
  if (!row) throw new Error(`no table row for ${model}`)
  return row
}

/** Expand a collapsed-by-default accordion section via its summary button. */
function expandSection(summaryName: RegExp) {
  fireEvent.click(screen.getByRole('button', { name: summaryName }))
}

// Full-App jsdom renders scale with ledger size; 5s flakes under parallel
// load, so the whole suite gets a 20s budget (individual heavier tests may
// still carry their own).
describe('acceptance: every JSON row appears in the UI', { timeout: 20000 }, () => {
  it('lists every ai.json model of the newest index version in the Model Details table with provider, italic release date, and score', () => {
    render(<App />)
    // Model Details starts collapsed; open it to reveal the table.
    expandSection(/Model Details/)
    const table = screen.getByRole('table', { name: 'Model Details' })
    expect(within(table).getAllByRole('row')).toHaveLength(latestIntelligence.length + 1)
    const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
    for (const entry of latestIntelligence) {
      const row = modelRow(table, entry.model)
      expect(row.textContent).toContain(entry.provider)
      expect(row.textContent).toContain(String(entry.score))
      // The release date renders in italics (<em>); "*" when unknown.
      const italic = row.querySelector('em')
      expect(italic).not.toBeNull()
      expect(italic?.textContent).toBe(entry.released ?? '*')
      // Costed rows show the total benchmark run cost as USD.
      if (entry.cost_usd !== undefined) {
        expect(row.textContent).toContain(usd.format(entry.cost_usd))
      }
    }
  })

  // Heavy data-driven tests scale with ledger size (every version × every
  // row); the default 5s timeout flakes under full-suite parallel load.
  it('switches the Model Details table between index-version snapshots via the version toggle', { timeout: 20000 }, () => {
    render(<App />)
    expandSection(/Model Details/)
    const table = screen.getByRole('table', { name: 'Model Details' })
    const versions = aaVersionsDesc(intelligence)
    const previousVersion = versions[1]
    const previousRows = filterByAAVersion(intelligence, previousVersion)
    // The version selector lives in the Model Details summary and drives the
    // chart and table.
    const versionButton = (version: string) => screen.getAllByRole('button', { name: version })[0]
    // Claude Opus 5 (max) was never re-measured under the newest index
    // version, so it only exists in the older snapshots.
    expect(within(table).queryByRole('button', { name: 'Claude Opus 5 (max)' })).not.toBeInTheDocument()
    fireEvent.click(versionButton(previousVersion))
    expect(within(table).getAllByRole('row')).toHaveLength(previousRows.length + 1)
    // Models that first appear under the newly shown version start selected:
    // their rows are not grayed out and they join the chart.
    expect(within(table).getByRole('button', { name: 'Claude Opus 5 (max)' })).toHaveAttribute('aria-pressed', 'true')
    // The v4.2 backfill snapshot is listed and selectable like any version.
    const v42Rows = filterByAAVersion(intelligence, 'v4.2')
    fireEvent.click(versionButton('v4.2'))
    expect(within(table).getAllByRole('row')).toHaveLength(v42Rows.length + 1)
    expect(within(table).getByRole('button', { name: 'Claude Opus 4.6 (max)' })).toHaveAttribute('aria-pressed', 'true')
    // The v4.1.1 backfill snapshot is listed and selectable like any version.
    const v411Rows = filterByAAVersion(intelligence, 'v4.1.1')
    fireEvent.click(versionButton('v4.1.1'))
    expect(within(table).getAllByRole('row')).toHaveLength(v411Rows.length + 1)
    expect(within(table).getByRole('button', { name: 'Kimi K3 (max)' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(table).getByRole('button', { name: 'Claude Fable 5 (max)' }).closest('tr')?.textContent).toContain('$5,455')
    // The v4.0.2 backfill snapshot is listed and selectable like any version.
    const v402Rows = filterByAAVersion(intelligence, 'v4.0.2')
    fireEvent.click(versionButton('v4.0.2'))
    expect(within(table).getAllByRole('row')).toHaveLength(v402Rows.length + 1)
    expect(within(table).getByRole('button', { name: 'GLM-5' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(table).getByRole('button', { name: 'Claude Opus 4.6 (max)' }).closest('tr')?.textContent).toContain('$2,486')
    expect(within(table).queryByRole('button', { name: 'Kimi K2 Thinking' })).toHaveAttribute('aria-pressed', 'true')
    // The v3.0 backfill snapshot is listed and selectable like any version.
    const historicalRows = filterByAAVersion(intelligence, 'v3.0')
    fireEvent.click(versionButton('v3.0'))
    expect(within(table).getAllByRole('row')).toHaveLength(historicalRows.length + 1)
    expect(within(table).getByRole('button', { name: 'Kimi K2 Thinking' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(table).queryByRole('button', { name: 'Claude Opus 4.6 (max)' })).not.toBeInTheDocument()
    fireEvent.click(versionButton(latestVersion))
    expect(within(table).getAllByRole('row')).toHaveLength(latestIntelligence.length + 1)
    expect(within(table).queryByRole('button', { name: 'Claude Sonnet 5 (max)' })).not.toBeInTheDocument()
    expect(versions).toEqual(['v5.1', 'v5.0.2', 'v4.3.2', 'v4.2', 'v4.1.1', 'v4.0.2', 'v3.0'])
  })

  it('selects every model of the shown version after mixing the Open Weights preset with version switches', { timeout: 20000 }, () => {
    // Regression: selection used to persist across version switches, so a
    // preset from another version could shrink the chart to a handful of
    // models (e.g. only Claude 4.5 Haiku) with no visible explanation.
    render(<App />)
    expandSection(/Model Details/)
    const table = screen.getByRole('table', { name: 'Model Details' })
    const section = table.closest('section') as HTMLElement
    const openWeights = () => within(section).getByRole('button', { name: 'Open Weights' })
    const versionButton = (version: string) => screen.getAllByRole('button', { name: version })[0]

    fireEvent.click(openWeights()) // preset on: only open-weight v4.3.2 models
    fireEvent.click(versionButton('v3.0'))
    fireEvent.click(openWeights()) // preset on for v3.0
    fireEvent.click(versionButton('v4.2'))

    const previousRows = filterByAAVersion(intelligence, 'v4.2')
    expect(within(table).getAllByRole('row')).toHaveLength(previousRows.length + 1)
    for (const entry of previousRows) {
      expect(within(table).getByRole('button', { name: entry.model })).toHaveAttribute('aria-pressed', 'true')
    }
    // The preset flag reflects the selection: a full version is showing.
    expect(openWeights()).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByText('No models selected')).not.toBeInTheDocument()
  })

  it('filters the Model Details table by vendor with additive provider buttons', () => {
    render(<App />)
    expandSection(/Model Details/)
    const table = screen.getByRole('table', { name: 'Model Details' })
    const section = table.closest('section') as HTMLElement
    const vendor = (name: string) => within(section).getByRole('button', { name })
    const assertSelection = (keep: (entry: (typeof latestIntelligence)[number]) => boolean) => {
      for (const entry of latestIntelligence) {
        expect(within(table).getByRole('button', { name: entry.model }), entry.model).toHaveAttribute(
          'aria-pressed',
          String(keep(entry)),
        )
      }
    }

    // Each button's outline is its provider's bar color (the chart color
    // key), independent of toggle state.
    expect(vendor('Alibaba')).toHaveStyle({ borderColor: '#F54F35' })
    expect(vendor('Google')).toHaveStyle({ borderColor: '#34A853' })

    // A single vendor button selects exactly that vendor's rows; the others
    // gray out, like the Open Weights preset.
    fireEvent.click(vendor('Alibaba'))
    assertSelection((entry) => entry.provider === 'Alibaba')

    // Additive: Google joins Alibaba. Subtractive: removing Alibaba leaves Google.
    fireEvent.click(vendor('Google'))
    fireEvent.click(vendor('Alibaba'))
    assertSelection((entry) => entry.provider === 'Google')

    // Toggling the last provider off restores the full selection.
    fireEvent.click(vendor('Google'))
    assertSelection(() => true)
    // ~140 row assertions over a full App render: exceeds the 5s default
    // under parallel-suite load, so this test carries an explicit budget.
  }, 15000)

  it('shows the predate note on versions with historical chart captures and expands the section when clicked', () => {
    render(<App />)
    // Newest version: no note, historical section collapsed.
    expect(screen.queryByRole('link', { name: 'Scores and costs predate the current index version' })).not.toBeInTheDocument()
    const historySummary = screen.getByRole('button', { name: 'Historical Artificial Analysis Intelligence charts' })
    expect(historySummary).toHaveAttribute('aria-expanded', 'false')

    // v4.1.1 is a historical snapshot: the note links to and opens the
    // historical section, which holds all four snapshots' captures.
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.1.1' })[0])
    const note = screen.getByRole('link', { name: 'Scores and costs predate the current index version' })
    expect(note).toHaveAttribute('href', '#historical-aa-title')
    fireEvent.click(note)
    expect(historySummary).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('img', { name: /Intelligence Index v4\.2 bar chart/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Intelligence Index v4\.1\.1 bar chart/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Intelligence Index v4\.0\.2 bar chart/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Intelligence Index v3\.0 bar chart/i })).toBeInTheDocument()
    // Each snapshot block opens with its version's highlights summary.
    expect(screen.getByText(/Fable 5\.1 and GPT-6 Astra dominate/)).toBeInTheDocument()
    expect(screen.getByText(/Open weight models close the gap/)).toBeInTheDocument()
    expect(screen.getByText(/Opus 4\.6 \(max\) is the best model in the world/)).toBeInTheDocument()
    expect(screen.getByText(/Gemini 3 Pro briefly takes the lead/)).toBeInTheDocument()

    // v3.0 is another historical snapshot: the note shows there too.
    fireEvent.click(screen.getAllByRole('button', { name: 'v3.0' })[0])
    expect(screen.getByRole('link', { name: 'Scores and costs predate the current index version' })).toBeInTheDocument()

    // v4.2 has captured charts since 2026-09-04: the note shows there too.
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.2' })[0])
    expect(screen.getByRole('link', { name: 'Scores and costs predate the current index version' })).toBeInTheDocument()
  })

  it('shows the selected index version’s snapshot in the Pareto Frontier section', () => {
    render(<App />)
    expandSection(/Pareto Frontier/)
    const section = screen.getByRole('heading', { name: 'Pareto Frontier' }).closest('section') as HTMLElement
    // Newest version by default: the current ledger dated by its page reads.
    expect(within(section).getByText(/Intelligence Index v5\.1 · Snapshot 2026-12-22/)).toBeInTheDocument()
    // v5.0.2 is dated by its archive capture (2026-12-16), not the current
    // ledger's read date.
    fireEvent.click(screen.getAllByRole('button', { name: 'v5.0.2' })[0])
    expect(within(section).getByText(/Intelligence Index v5\.0\.2 · Snapshot 2026-12-16/)).toBeInTheDocument()
    // v4.3.2 has no captured charts either; its snapshot still dates by its
    // own archive capture (2026-10-27), never the current ledger's read date.
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.3.2' })[0])
    expect(within(section).getByText(/Intelligence Index v4\.3\.2 · Snapshot 2026-10-27/)).toBeInTheDocument()
    // Historical versions with chart captures use the same archive dates.
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.2' })[0])
    expect(within(section).getByText(/Intelligence Index v4\.2 · Snapshot 2026-09-04/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.1.1' })[0])
    expect(within(section).getByText(/Intelligence Index v4\.1\.1 · Snapshot 2026-08-11/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.0.2' })[0])
    expect(within(section).getByText(/Intelligence Index v4\.0\.2 · Snapshot 2026-02-19/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'v3.0' })[0])
    expect(within(section).getByText(/Intelligence Index v3\.0 · Snapshot 2025-12-30/)).toBeInTheDocument()
  })

  it('mirrors open-weight Intelligence selections in Pareto and recalculates its frontier', () => {
    render(<App />)
    expandSection(/Model Details/)
    expandSection(/Pareto Frontier/)
    const table = screen.getByRole('table', { name: 'Model Details' })
    const intelligenceSection = table.closest('section') as HTMLElement
    const section = screen.getByRole('heading', { name: 'Pareto Frontier' }).closest('section') as HTMLElement
    const point = (model: string) => within(section).queryByRole('button', {
      name: (accessibleName) => accessibleName.startsWith(`${model},`),
    })

    // Independently verified from ai.json: closed-weight models dominate Kimi
    // and Amazon in the full set, but not within the open-weight subset.
    expect(point('Kimi K3.1 Pro')?.getAttribute('aria-label')).not.toContain('Pareto frontier')
    expect(point('Amazon Ergo')?.getAttribute('aria-label')).not.toContain('Pareto frontier')
    expect(point('Gemini 4 Carbon (high)')).toBeInTheDocument()

    fireEvent.click(within(intelligenceSection).getByRole('button', { name: 'Open Weights' }))

    expect(point('Kimi K3.1 Pro')?.getAttribute('aria-label')).toContain('Pareto frontier')
    // DeepSeek V4.1 Flash 1214 (41, $623) joins the open-weight frontier;
    // Amazon Ergo (38, $1,417) is dominated by it (lower score, higher
    // cost) and drops off.
    expect(point('DeepSeek V4.1 Flash 1214 (max)')?.getAttribute('aria-label')).toContain('Pareto frontier')
    expect(point('Amazon Ergo')?.getAttribute('aria-label')).not.toContain('Pareto frontier')
    for (const entry of latestIntelligence.filter((entry) => entry.cost_usd !== undefined)) {
      if (entry.open_weight) {
        expect(point(entry.model), entry.model).toBeInTheDocument()
      } else {
        expect(point(entry.model), entry.model).not.toBeInTheDocument()
      }
    }
  })

  it('preserves manual include and exclude overrides through major filters in both charts', () => {
    render(<App />)
    expandSection(/Model Details/)
    expandSection(/Pareto Frontier/)
    const table = screen.getByRole('table', { name: 'Model Details' })
    const intelligenceSection = table.closest('section') as HTMLElement
    const paretoSection = screen.getByRole('heading', { name: 'Pareto Frontier' }).closest('section') as HTMLElement
    const closed = 'Gemini 4 Carbon (high)'
    const open = 'Kimi K3.1 Pro'
    const flash = 'Kimi K3.2 Flash'
    const rowButton = (model: string) => within(table).getByRole('button', { name: model })
    const point = (model: string) => within(paretoSection).queryByRole('button', {
      name: (accessibleName) => accessibleName.startsWith(`${model},`),
    })

    fireEvent.click(within(intelligenceSection).getByRole('button', { name: 'Open Weights' }))
    expect(rowButton(closed)).toHaveAttribute('aria-pressed', 'false')
    expect(rowButton(open)).toHaveAttribute('aria-pressed', 'true')
    expect(rowButton(flash)).toHaveAttribute('aria-pressed', 'true')

    // Include a closed-weight exception and exclude an open-weight one.
    fireEvent.click(rowButton(closed))
    fireEvent.click(rowButton(open))
    expect(rowButton(closed)).toHaveAttribute('aria-pressed', 'true')
    expect(rowButton(open)).toHaveAttribute('aria-pressed', 'false')

    // A later major filter must not erase those manual decisions.
    fireEvent.click(within(intelligenceSection).getByRole('button', { name: 'Google' }))
    expect(rowButton(closed)).toHaveAttribute('aria-pressed', 'true')
    expect(rowButton(open)).toHaveAttribute('aria-pressed', 'false')
    const overrides = within(intelligenceSection).getByRole('group', { name: 'Manual chart selection overrides' })
    expect(within(overrides).getByText(`+ ${closed}`)).toBeInTheDocument()
    expect(within(overrides).getByText(`− ${open}`)).toBeInTheDocument()
    expect(within(rowButton(closed)).getByTestId('VisibilityIcon')).toBeInTheDocument()
    expect(within(rowButton(open)).getByTestId('VisibilityOffIcon')).toBeInTheDocument()
    expect(point(closed)).toBeInTheDocument()
    expect(point(open)).not.toBeInTheDocument()

    // The same row control deselects and re-enables after the filters.
    fireEvent.click(rowButton(closed))
    expect(rowButton(closed)).toHaveAttribute('aria-pressed', 'false')
    expect(point(closed)).not.toBeInTheDocument()
    fireEvent.click(rowButton(closed))
    expect(rowButton(closed)).toHaveAttribute('aria-pressed', 'true')
    expect(point(closed)).toBeInTheDocument()
  })

  it('expands Pareto to every costed effort variant of selected models within the active version', () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.2' })[0])
    expandSection(/Model Details/)
    expandSection(/Pareto Frontier/)
    const table = screen.getByRole('table', { name: 'Model Details' })
    const paretoSection = screen.getByRole('heading', { name: 'Pareto Frontier' }).closest('section') as HTMLElement
    const point = (model: string) => within(paretoSection).queryByRole('button', {
      name: (accessibleName) => accessibleName.startsWith(`${model},`),
    })
    const max = 'GPT-6 Astra (max)'
    const xhigh = 'GPT-6 Astra (xhigh)'
    const high = 'GPT-6 Astra (high)'

    // Select only the max variant of this family in the Intelligence chart.
    fireEvent.click(within(table).getByRole('button', { name: xhigh }))
    fireEvent.click(within(table).getByRole('button', { name: high }))
    expect(point(max)).toBeInTheDocument()
    expect(point(xhigh)).not.toBeInTheDocument()
    expect(point(high)).not.toBeInTheDocument()

    const toggle = within(paretoSection).getByRole('switch', { name: 'Show all effort levels' })
    fireEvent.click(toggle)
    expect(toggle).toBeChecked()
    expect(point(max)?.getAttribute('aria-label')).toContain('intelligence 55, cost $4,064.00')
    expect(point(xhigh)?.getAttribute('aria-label')).toContain('intelligence 54, cost $2,778.00')
    expect(point(high)?.getAttribute('aria-label')).toContain('intelligence 53, cost $2,039.00')
    // Effort expansion is Pareto-only and does not reselect table rows.
    expect(within(table).getByRole('button', { name: xhigh })).toHaveAttribute('aria-pressed', 'false')
    expect(within(table).getByRole('button', { name: high })).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(toggle)
    expect(point(xhigh)).not.toBeInTheDocument()
    expect(point(high)).not.toBeInTheDocument()
  })

  it('lists every news.json entry in Hand Picked News as a dated link', () => {
    render(<App />)
    // Hand Picked News starts collapsed with a top-3 preview; open it so the
    // remaining entries join the list.
    expandSection(/Hand Picked News/)
    const section = screen.getByRole('heading', { name: 'Hand Picked News' }).closest('section') as HTMLElement
    const mastraUrl = 'https://mastra.ai/research/decision-models-pareto-frontier'
    const mastraLink = within(section).getByRole('link', { name: mastraUrl })
    expect(mastraLink.closest('li')?.textContent).toContain('2026-12-21')
    expect(within(section).getAllByRole('listitem')).toHaveLength(news.length)
    for (const entry of news) {
      const link = within(section).getByRole('link', { name: entry.url })
      expect(link).toHaveAttribute('href', entry.url)
      expect(link.closest('li')?.textContent).toContain(entry.date)
    }
  })

  it('lists every hardware.json row in the hosting-sizes table with its source link', () => {
    render(<App />)
    const table = screen.getByRole('table', { name: 'Unsloth Open Weight Hosting Sizes' })
    // The intelligence column is labeled with its index version so scores are
    // never read as version-agnostic; AA Progress is the cross-version scale.
    expect(within(table).getByText(`Intelligence (${latestVersion})`)).toBeInTheDocument()
    expect(within(table).getByText('AA Progress')).toBeInTheDocument()
    expect(within(table).getAllByRole('row')).toHaveLength(hardware.length + 1)
    for (const h of hardware) {
      const link = within(table).getByRole('link', { name: h.model })
      expect(link).toHaveAttribute('href', h.url)
      const row = link.closest('tr') as HTMLElement
      expect(row.textContent).toContain(h.provider)
      expect(row.textContent).toContain(h.total_params)
      for (const size of [h.iq1_m_gb, h.q2_k_xl_gb, h.q4_k_xl_gb, h.other_size_gb]) {
        if (size != null) expect(row.textContent).toContain(String(size))
      }
      if (h.other_format) expect(row.textContent).toContain(h.other_format)
      expect(row.textContent).toContain(
        h.intelligence_score == null ? '*' : String(h.intelligence_score),
      )
      if (h.progress != null) expect(row.textContent).toContain(String(h.progress))
    }
  })

  it('curates the requested Unsloth rows and measured GGUF/safetensors sizes', () => {
    render(<App />)
    const table = screen.getByRole('table', { name: 'Unsloth Open Weight Hosting Sizes' })

    expect(within(table).queryByRole('link', { name: 'GLM-5.2 (max)' })).not.toBeInTheDocument()
    expect(within(table).queryByRole('link', { name: 'Qwen3.8 2.4T A95B' })).not.toBeInTheDocument()

    const link = within(table).getByRole('link', { name: 'DeepSeek V4.1 Flash 1214' })
    expect(link).toHaveAttribute('href', 'https://huggingface.co/unsloth/DeepSeek-V4.1-Flash-1214-GGUF')
    const row = link.closest('tr') as HTMLElement
    for (const value of ['DeepSeek', '763B', '250.4', '334.79', '506.85', '330.2']) {
      expect(row).toHaveTextContent(value)
    }

    const kimiLink = within(table).getByRole('link', { name: 'Kimi K3.1 Pro' })
    expect(kimiLink).toHaveAttribute('href', 'https://huggingface.co/unsloth/Kimi-K3.1-Pro')
    const kimiRow = kimiLink.closest('tr') as HTMLElement
    const kimiCells = within(kimiRow).getAllByRole('cell').map((cell) => cell.textContent)
    expect(kimiCells).toEqual([
      'Kimi K3.1 Pro',
      'Moonshot AI',
      '43',
      '337.2',
      '2.8T',
      '*',
      '*',
      '*',
      'Safetensors (8-bit/BF16)',
      '1561.29',
    ])
  })

  it('marks the maintainer-flagged unusable 6.2 models with struck names, dotted scores, and dashed bars', () => {
    render(<App />)
    expandSection(/Model Details/)
    const table = screen.getByRole('table', { name: /Model Details/ })
    // GPT-6.2 Astra has no v5.1 aggregate, so both flagged 6.2 rows are
    // checked in the frozen v5.0.2 snapshot where both still exist.
    fireEvent.click(screen.getAllByRole('button', { name: 'v5.0.2' })[0])
    const archive502 = filterByAAVersion(intelligence, 'v5.0.2')
    for (const model of ['GPT-6.2 Astra (max)', 'GPT-6.2 Sol (max)']) {
      const toggle = within(table).getByRole('button', { name: model })
      // Struck-through model name with the maintainer's explanation on hover.
      expect(toggle.style.textDecoration).toBe('line-through')
      expect(toggle.title).toContain('unusable in practice')
      const row = toggle.closest('tr') as HTMLElement
      // Dotted-underlined score: the measurement is real, the warning is
      // about practical usability.
      const score = row.querySelector('span[style*="dotted"]') as HTMLElement
      expect(score).not.toBeNull()
      expect(score.textContent).toBe(String(archive502.find((e) => e.model === model)?.score))
    }
    // Unflagged models keep plain names.
    const control = within(table).getByRole('button', { name: 'Claude Fable 5.2 (max)' })
    expect(control.style.textDecoration).not.toBe('line-through')
    // The bar chart strikes their axis labels and dashes their bar outlines
    // (emotion-generated selectors keyed on the entries' band indexes).
    const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent).join('\n')
    expect(css).toMatch(/stroke-dasharray:\s*5 3/)
    expect(css).toMatch(/line-through/)
  })

  it('shows the beyond-Unsloth resource links in the hardware section', () => {
    render(<App />)
    const section = screen.getByRole('heading', { name: 'HuggingFace Estimated Hardware' }).closest('section') as HTMLElement
    expect(within(section).getByText(/Beyond Unsloth/)).toBeInTheDocument()
    const resources: Array<[string, string]> = [
      ['NVIDIA Kimi K3.1 Pro NVFP4 — 1,605.13 GB (Hugging Face)', 'https://huggingface.co/nvidia/Kimi-K3.1-Pro-NVFP4'],
      ['vLLM recipe: Kimi K3.1 Pro', 'https://recipes.vllm.ai/moonshotai/Kimi-K3.1-Pro'],
      ['vLLM recipe: Inkling 2 Small', 'https://recipes.vllm.ai/thinkingmachines/Inkling-2-Small'],
      ['Z.ai GLM-5.4 MXFP8 — 780.24 GB (official Hugging Face)', 'https://huggingface.co/zai-org/GLM-5.4'],
      ['GLM-5.4 GGUF — Q4_K_M 427.59 GB (custom llama.cpp branch)', 'https://huggingface.co/Xylolabs/GLM-5.4-GGUF'],
      ['vLLM recipe: GLM-5.4', 'https://recipes.vllm.ai/zai-org/GLM-5.4'],
      ['SGLang cookbook: GLM-5.4', 'https://cookbook.sglang.io/autoregressive/GLM/GLM-5.4'],
      ['Inco Splash — Apple-silicon engine (loads Unsloth GGUF + MLX)', 'https://github.com/incoai/splash'],
    ]
    for (const [label, href] of resources) {
      expect(within(section).getByRole('link', { name: label })).toHaveAttribute('href', href)
    }
  })

  it('flags the claudese Claude models unusable with their own reason, not the 6.2 symptoms', () => {
    render(<App />)
    expandSection(/Model Details/)
    const table = screen.getByRole('table', { name: /Model Details/ })
    // Opus 5 and GPT-6.2 Astra have no v5.1 aggregate; their flags live in
    // the frozen v5.0.2 snapshot.
    fireEvent.click(screen.getAllByRole('button', { name: 'v5.0.2' })[0])
    const toggle = within(table).getByRole('button', { name: 'Claude Opus 5 (max)' })
    expect(toggle.style.textDecoration).toBe('line-through')
    expect(toggle.title).toContain('unusable in practice')
    expect(toggle.title).toContain('too verbose, uses way too many tokens = claudese')
    expect(toggle.title).not.toContain('instruction drift')
    // The 6.2 rows keep their maintainer-supplied symptom detail.
    const astra = within(table).getByRole('button', { name: 'GPT-6.2 Astra (max)' })
    expect(astra.title).toContain('silly follow-up questions and instruction drift')
    // The flag is a model-level maintainer judgment, so the frozen v4.x
    // snapshot rows carry it too (annotation only: scores/costs unchanged).
    fireEvent.click(screen.getAllByRole('button', { name: 'v4.3.2' })[0])
    for (const model of ['Claude Sonnet 5 (max)', 'Claude Opus 5 (max)', 'Claude Fable 5 (max)']) {
      const historical = within(table).getByRole('button', { name: model })
      expect(historical.style.textDecoration).toBe('line-through')
      expect(historical.title).toContain('unusable in practice')
      expect(historical.title).toContain('too verbose, uses way too many tokens = claudese')
      expect(historical.title).not.toContain('instruction drift')
    }
  })

  it('overlays gray hatch stripes on maintainer-flagged bars', () => {
    render(<App />)
    const flagged = latestIntelligence.filter((e) => e.unusable)
    expect(flagged.length).toBeGreaterThan(0)
    const patterns = document.querySelectorAll('pattern[data-unusable-hatch]')
    expect(patterns).toHaveLength(flagged.length)
    for (const entry of flagged) {
      const pattern = document.querySelector(`pattern[data-unusable-hatch="${entry.model}"]`)
      expect(pattern, `hatch for ${entry.model}`).not.toBeNull()
      const rects = pattern!.querySelectorAll('rect')
      // Muted provider-color base + gray diagonal stripe (AA-style doubt).
      expect(rects).toHaveLength(2)
      expect(rects[0].getAttribute('fill')).toBe(entry.color)
      expect(rects[1].getAttribute('fill')).toBe('#9e9e9e')
    }
    const css = Array.from(document.querySelectorAll('style')).map((s) => s.textContent).join('\n')
    expect(css).toMatch(/fill:\s*url\(#\S*unusable-hatch-\d+\)/)
  })

  it('lists every gpu.json row in the GPU table', () => {
    render(<App />)
    const table = screen.getByRole('table', { name: 'GPU Specifications' })
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(gpu.length + 1)
    for (const g of gpu) {
      const row = rows.find((r) => r.textContent?.includes(g.model))
      expect(row, `row for ${g.model}`).toBeDefined()
      expect(row?.textContent).toContain(g.date)
      if (g.memory) expect(row?.textContent).toContain(g.memory)
      if (g.memory_type) expect(row?.textContent).toContain(g.memory_type)
      if (g.memory_bandwidth_gbs !== null) expect(row?.textContent).toContain(String(g.memory_bandwidth_gbs))
      if (g.fp16_tflops !== null) expect(row?.textContent).toContain(String(g.fp16_tflops))
    }
  })

  it('lists every machines.json row in the Local Hardware table with price and link', () => {
    render(<App />)
    const table = screen.getByRole('table', { name: 'Local AI Machines' })
    expect(within(table).getAllByRole('row')).toHaveLength(machines.length + 1)
    for (const m of machines) {
      const link = within(table).getByRole('link', { name: m.machine })
      expect(link).toHaveAttribute('href', m.url)
      const row = link.closest('tr') as HTMLElement
      expect(row.textContent).toContain(m.chip)
      expect(row.textContent).toContain(String(m.vram_gb))
      if (m.price_usd !== null) {
        expect(row.textContent).toContain(`$${m.price_usd.toLocaleString('en-US')}`)
      }
    }
  })

  it('curates new local AI machines and the DGX Spark price history', async () => {
    render(<App />)
    const table = screen.getByRole('table', { name: 'Local AI Machines' })
    const expected = [
      {
        machine: 'NVIDIA DGX Spark Founders Edition (128GB/4TB)',
        chip: 'NVIDIA GB10 Grace Blackwell',
        vram: '128',
        bandwidth: '273',
        price: '$6,950',
        url: 'https://marketplace.nvidia.com/en-us/enterprise/personal-ai-supercomputers/dgx-spark/',
      },
      {
        machine: 'Dell Pro Precision with GB10 (FCM1253, 128GB/2TB)',
        chip: 'NVIDIA GB10 Grace Blackwell',
        vram: '128',
        bandwidth: '273',
        price: '$8,111',
        url: 'https://www.dell.com/en-us/shop/desktop-computers/spd/dellpromaxwithgb10fcm1253',
      },
      {
        machine: 'AMD Ryzen AI Halo Developer Platform (Gorgon Halo, 192GB/2TB)',
        chip: 'AMD Ryzen AI Max+ PRO 495',
        vram: '192',
        bandwidth: '273',
        price: '$7,299.99',
        url: 'https://www.microcenter.com/product/717068/amd-ryzen-ai-halo-developer-platform-with-ryzen-ai-max-pro-495-processor-linux-os',
      },
      {
        machine: 'NVIDIA DGX Spark 64GB (OEM starting price)',
        chip: 'NVIDIA GB10 Grace Blackwell',
        vram: '64',
        bandwidth: '273',
        price: '$4,999',
        url: 'https://blogs.nvidia.com/blog/local-ai-dgx-spark-64gb-sync/',
      },
    ]
    for (const item of expected) {
      const link = within(table).getByRole('link', { name: item.machine })
      expect(link).toHaveAttribute('href', item.url)
      const row = link.closest('tr') as HTMLElement
      for (const value of [item.chip, item.vram, item.bandwidth, item.price]) expect(row).toHaveTextContent(value)
    }

    const history = within(table).getByRole('button', {
      name: 'Price history for NVIDIA DGX Spark Founders Edition (128GB/4TB)',
    })
    fireEvent.mouseOver(history)
    const tooltip = await screen.findByRole('tooltip')
    for (const value of ['2025-10', '$3,999', '2026-02', '$4,699', '2026-10', '$6,950']) {
      expect(tooltip).toHaveTextContent(value)
    }
    expect(within(tooltip).getByRole('link', { name: '2026-02' })).toHaveAttribute(
      'href',
      'https://forums.developer.nvidia.com/t/2-23-2026-price-change-announcement/361713',
    )
    for (const machine of expected.slice(1)) {
      expect(screen.queryByRole('button', { name: `Price history for ${machine.machine}` })).not.toBeInTheDocument()
    }
  })

  it('shows sourced Apple high-memory price comparisons', async () => {
    render(<App />)
    const table = screen.getByRole('table', { name: 'Local AI Machines' })
    for (const machine of [
      'Mac Studio (M5 Ultra, 2026)',
      'Mac Studio (M5 Max, 2026)',
      'Mac mini (M5 Pro, 2026)',
      'Mac mini (M6, 2026)',
    ]) {
      expect(within(table).getByRole('button', { name: `Price history for ${machine}` })).toBeInTheDocument()
    }

    fireEvent.mouseOver(within(table).getByRole('button', { name: 'Price history for Mac Studio (M5 Ultra, 2026)' }))
    const tooltip = await screen.findByRole('tooltip')
    for (const value of ['2025-03', '$5,599', '2026-03', '$5,999', '2026-08', '$9,499', 'M3 Ultra', 'M5 Ultra']) {
      expect(tooltip).toHaveTextContent(value)
    }
  })
  it('shows every decision.json row as a labeled bar in the top Decision Index section', () => {
    // Pin a concrete canvas so MUI X draws the chart in jsdom (no layout engine).
    const restoreCanvas = pinChartCanvas()
    try {
      render(<App />)
      const section = screen.getByRole('heading', { name: 'Artificial Analysis Decision Index' }).closest('section') as HTMLElement
      expect(within(section).getByRole('link', { name: 'Source' })).toHaveAttribute(
        'href',
        'https://artificialanalysis.ai/articles/artificial-analysis-decision-index',
      )
      expect(within(section).getAllByText('Drex Max v2.5').length).toBeGreaterThan(0)
      expect(within(section).queryByText('Drex Max v2', { exact: true })).not.toBeInTheDocument()
      for (const entry of decision) {
        expect(within(section).getAllByText(entry.model).length).toBeGreaterThan(0)
      }
      // One bar per row (MUI X v9 renders .MuiBarChart-element per bar).
      expect(section.querySelectorAll('.MuiBarChart-element')).toHaveLength(decision.length)
    } finally {
      restoreCanvas()
    }
  })

  it('switches the Decision Index chart between the current version and the v1.0 snapshot', () => {
    const restoreCanvas = pinChartCanvas()
    try {
      render(<App />)
      const section = screen.getByRole('heading', { name: 'Artificial Analysis Decision Index' }).closest('section') as HTMLElement
      // Newest version (v2.1) by default: a v2.1-only model leads the chart.
      expect(within(section).getAllByText('Bison 31B').length).toBeGreaterThan(0)
      expect(section.querySelectorAll('.MuiBarChart-element')).toHaveLength(decision.length)
      // The legend summary's version selector swaps in the archived v1.0 rows.
      fireEvent.click(within(section).getByRole('button', { name: 'v1.0' }))
      expect(section.querySelectorAll('.MuiBarChart-element')).toHaveLength(decisionV10.length)
      for (const entry of decisionV10) {
        expect(within(section).getAllByText(entry.model).length).toBeGreaterThan(0)
      }
      expect(within(section).queryByText('Bison 31B')).not.toBeInTheDocument()
      // The version click does not expand the legend accordion.
      expect(screen.getByRole('button', { name: /Decision Models Details/i })).toHaveAttribute('aria-expanded', 'false')
    } finally {
      restoreCanvas()
    }
  }, 10000)

  it('lists every decision.json provider in Decision Models Details, one distinct color per company', () => {
    render(<App />)
    expandSection(/Decision Models Details/)
    const content = document.getElementById('decision-details-content') as HTMLElement
    const providers = [...new Set(decision.map((entry) => entry.provider))]
    for (const provider of providers) {
      expect(within(content).getByText(provider), provider).toBeInTheDocument()
    }
    for (const entry of decision) {
      const modelAndScore = new RegExp(`${entry.model.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\(${entry.score}\\)`)
      expect(within(content).getByText(modelAndScore), entry.model).toBeInTheDocument()
    }
    const swatchFor = (provider: string) =>
      within(content).getByText(provider).closest('li')?.querySelector('[aria-hidden]') as HTMLElement
    // AA captured these four companies at #000000; decision.json now carries
    // each vendor's brand color (2026-11-14) and the legend shows exactly it.
    const brandColors: Record<string, string> = {
      'Liquid AI': '#7B3AED',
      Subquadratic: '#E04E1F',
      'Nace.AI': '#1264A3',
      Fastino: '#FF7A4C',
    }
    for (const [provider, color] of Object.entries(brandColors)) {
      expect(swatchFor(provider), provider).toHaveStyle({ backgroundColor: color })
    }
    // A company that is also a known intelligence provider carries its
    // ai.json color verbatim in decision.json (synced at data-entry time;
    // OpenAI is #1f1f1f in both files).
    expect(swatchFor('OpenAI')).toHaveStyle({ backgroundColor: '#1f1f1f' })
    // Full-app render plus ~40 queries: carry an explicit budget like the
    // provider-filter acceptance test.
  }, 10000)

  it('navigates via a fixed section menu whose anchor links all resolve on the page', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Section menu' }))
    const menu = screen.getByRole('menu')
    // MUI Menu assigns role="menuitem" to its items even though they render
    // as <a href="#..."> anchors.
    const links = within(menu).getAllByRole('menuitem')
    expect(links.map((link) => link.textContent)).toEqual([
      'Decision Index',
      'Intelligence chart',
      'Model Details',
      'Hand Picked News',
      'Pareto Frontier',
      'Historical charts',
      'Estimated Hardware',
      'GPU Hardware',
      'Local Hardware',
      'Sources',
    ])
    // Every menu entry must target a section id that actually exists.
    for (const link of links) {
      const href = link.getAttribute('href') ?? ''
      expect(href.startsWith('#')).toBe(true)
      expect(document.querySelector(href), `${link.textContent} -> ${href}`).not.toBeNull()
    }
  })

  it('credits the Artificial Analysis Intelligence Index with its version number in the footer', () => {
    render(<App />)
    const footer = screen.getByRole('contentinfo')
    const credit = within(footer).getByRole('link', { name: 'Artificial Analysis Intelligence Index v5.1' })
    // v5.0.1 is a regrade with no announcement article; the methodology
    // page's version history is the version authority.
    expect(credit).toHaveAttribute('href', 'https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5-1')
  })
})
