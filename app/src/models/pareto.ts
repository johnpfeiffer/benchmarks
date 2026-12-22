import { modelMatchKey } from './merge'
import type { ModelEntry } from './types'

export interface ParetoPoint {
  /** Include the effort variant in the name, e.g. Model (high). */
  model: string
  provider: string
  intelligence: number
  /** Total cost of running the benchmark, not price per million tokens. */
  cost_usd: number
  color?: string
}

export interface ParetoDataset {
  benchmark_version: string
  date: string
  sample: boolean
  models: ParetoPoint[]
}

/**
 * Metadata for the current ledger's snapshot: which aa_version block feeds
 * the chart by default, and the date of its latest model-page update. Bump
 * the date when adding or refreshing rows, and the version when a new index
 * becomes the current ledger. Historical versions use their frozen ledger
 * capture dates (see INTELLIGENCE_SNAPSHOT_DATES).
 * v5.1 (2026-12-19) is composition-changing: CritPt v2 was replaced by
 * FrontierPhysics (same 10% weight), AutomationBench-AA upgraded to 1.5
 * (100 tasks x3 runs), and GDP.pdf to v1.1 (agents for generation and
 * grading). The whole v5.0.2 ledger moved to the frozen ai-2026-12-16.json
 * archive; ai.json holds only v5.1 rows, re-read from the v5.1 model pages
 * on 2026-12-19 (21 of 38 models had a measured v5.1 aggregate).
 */
export const PARETO_SNAPSHOT_AA_VERSION = 'v5.1'
export const PARETO_SNAPSHOT_VERSION = `Artificial Analysis Intelligence Index ${PARETO_SNAPSHOT_AA_VERSION}`
export const PARETO_SNAPSHOT_DATE = '2026-12-22'

function effortFamilyKey(entry: ModelEntry): string {
  return `${entry.aa_version}\0${entry.provider.toLowerCase()}\0${modelMatchKey(entry.model)}`
}

/**
 * Expand selected rows to every effort variant of the same model family.
 * Provider and index version are part of the family key so similarly named
 * models and historical snapshots never leak into the comparison. Selected
 * rows are kept first and matching siblings are appended without duplicates.
 */
export function expandSelectedEffortVariants(
  selected: readonly ModelEntry[],
  all: readonly ModelEntry[],
): ModelEntry[] {
  const families = new Set(selected.map(effortFamilyKey))
  const selectedIds = new Set(selected.map((entry) => entry.id))
  return [
    ...selected,
    ...all.filter((entry) => !selectedIds.has(entry.id) && families.has(effortFamilyKey(entry))),
  ]
}

/**
 * Build the published snapshot for one index version from the rows carrying
 * a measured total benchmark cost. Every point pairs the score and cost read
 * from the same model page under the same index version, so the snapshot
 * stays single-version even though the data keeps older versions around.
 * Rows without a cost are skipped: the log cost axis needs a real positive
 * cost and omitting a row beats inventing one. A version with no costed rows
 * yields an empty models list (the section shows a notice instead of a
 * chart), so this output is NOT guaranteed to satisfy parseParetoDataset —
 * the real data's per-version validity is pinned in data.test.ts.
 */
export function paretoSnapshotFromModels(
  entries: readonly ModelEntry[],
  aaVersion: string = PARETO_SNAPSHOT_AA_VERSION,
  date: string = PARETO_SNAPSHOT_DATE,
): ParetoDataset {
  const models = entries
    .filter((entry) => entry.aa_version === aaVersion && typeof entry.cost_usd === 'number')
    .map((entry) => ({
      model: entry.model,
      provider: entry.provider,
      intelligence: entry.score,
      cost_usd: entry.cost_usd as number,
      ...(entry.color ? { color: entry.color } : {}),
    }))
  return { benchmark_version: `Artificial Analysis Intelligence Index ${aaVersion}`, date, sample: false, models }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a JSON object.')
  return value as Record<string, unknown>
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} is required.`)
  return value.trim()
}

/** A single snapshot prevents silently joining scores/costs from different index versions. */
export function parseParetoDataset(value: unknown): ParetoDataset {
  const raw = record(value)
  const benchmark_version = requiredText(raw.benchmark_version, 'benchmark_version')
  const date = requiredText(raw.date, 'date')
  const timestamp = Date.parse(`${date}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
    throw new Error('date must be a valid YYYY-MM-DD date.')
  }
  if (typeof raw.sample !== 'boolean') throw new Error('sample must be true for example data or false for measured data.')
  if (!Array.isArray(raw.models) || raw.models.length === 0 || raw.models.length > 1000) {
    throw new Error('models must contain between 1 and 1000 points.')
  }
  const seen = new Set<string>()
  const models = raw.models.map((value, i) => {
    const row = record(value)
    const model = requiredText(row.model, `Model ${i + 1}: model`)
    // INV-001: every plotted model has a provider.
    const provider = requiredText(row.provider, `${model}: provider`)
    const { intelligence, cost_usd, color } = row
    if (typeof intelligence !== 'number' || !Number.isFinite(intelligence) || intelligence < 0 || intelligence > 100) {
      throw new Error(`${model}: intelligence must be a number from 0 to 100.`)
    }
    if (typeof cost_usd !== 'number' || !Number.isFinite(cost_usd) || cost_usd <= 0) {
      throw new Error(`${model}: cost_usd must be positive for the logarithmic axis.`)
    }
    if (color !== undefined && (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color))) {
      throw new Error(`${model}: color must be a six-digit hex color.`)
    }
    const key = `${provider.toLowerCase()}:${model.toLowerCase()}`
    if (seen.has(key)) throw new Error(`${model}: duplicate model/provider; include the effort variant in model.`)
    seen.add(key)
    return { model, provider, intelligence, cost_usd, ...(typeof color === 'string' ? { color } : {}) }
  })
  return { benchmark_version, date, sample: raw.sample, models }
}

/** Minimize cost, maximize intelligence. Identical tradeoffs remain on the frontier. */
export function paretoFrontier(points: readonly ParetoPoint[]): ParetoPoint[] {
  return points.filter(point => !points.some(other =>
    other.cost_usd <= point.cost_usd && other.intelligence >= point.intelligence &&
    (other.cost_usd < point.cost_usd || other.intelligence > point.intelligence),
  )).sort((a, b) => a.cost_usd - b.cost_usd)
}

/**
 * The dotted trail drawn through the frontier. The cheapest frontier point
 * sits far left of the price cluster as a stray dot (today gpt-oss), so the
 * trail starts from the second-cheapest frontier point; the stray dot itself
 * stays on the chart and keeps its frontier status.
 */
export function paretoFrontierTrail(frontier: readonly ParetoPoint[]): ParetoPoint[] {
  return frontier.slice(1)
}

export function meetsParetoTarget(point: ParetoPoint, maxCost: number, minIntelligence: number): boolean {
  return point.cost_usd < maxCost && point.intelligence > minIntelligence
}

/** Fixed extents for the snapshot keep the chart stable while adjusting thresholds. */
export function paretoBounds(points: readonly ParetoPoint[]) {
  const costs = points.map(p => p.cost_usd)
  const scores = points.map(p => p.intelligence)
  return {
    minCost: Math.max(Number.MIN_VALUE, Math.min(...costs) / 1.5),
    maxCost: Math.min(Number.MAX_VALUE, Math.max(...costs) * 1.5),
    minScore: Math.max(0, Math.floor((Math.min(...scores) - 5) / 5) * 5),
    maxScore: Math.min(100, Math.ceil((Math.max(...scores) + 5) / 5) * 5),
  }
}
