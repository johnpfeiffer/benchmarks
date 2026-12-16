import { describe, expect, it } from 'vitest'
import { expandSelectedEffortVariants, paretoFrontier, paretoFrontierTrail, parseParetoDataset, meetsParetoTarget, paretoSnapshotFromModels, PARETO_SNAPSHOT_AA_VERSION, PARETO_SNAPSHOT_DATE, PARETO_SNAPSHOT_VERSION } from '../pareto'
import type { ModelEntry } from '../types'

const rows = [
  { model: 'Cheap', provider: 'A', intelligence: 40, cost_usd: 100 },
  { model: 'Worse at same cost', provider: 'B', intelligence: 35, cost_usd: 100 },
  { model: 'Same score, dearer', provider: 'A', intelligence: 40, cost_usd: 200 },
  { model: 'Balanced', provider: 'B', intelligence: 50, cost_usd: 300 },
  { model: 'Identical tradeoff', provider: 'C', intelligence: 50, cost_usd: 300 },
  { model: 'Best', provider: 'A', intelligence: 60, cost_usd: 1000 },
]
const dataset = { benchmark_version: 'test', date: '2026-09-06', sample: true, models: rows }

describe('Pareto comparison', () => {
  it('keeps nondominated ties and orders the frontier by increasing cost without mutating input', () => {
    const points = parseParetoDataset(dataset).models.reverse()
    const before = [...points]
    expect(paretoFrontier(points).map(p => p.model)).toEqual(['Cheap', 'Identical tradeoff', 'Balanced', 'Best'])
    expect(points).toEqual(before)
  })

  it('drops the cheapest frontier point from the dotted trail only', () => {
    const frontier = paretoFrontier(parseParetoDataset(dataset).models)
    expect(frontier.map(p => p.model)).toEqual(['Cheap', 'Balanced', 'Identical tradeoff', 'Best'])
    // The cheapest frontier point renders as a stray dot far left of the
    // cluster, so the drawn trail starts from the second point.
    expect(paretoFrontierTrail(frontier).map(p => p.model)).toEqual(['Balanced', 'Identical tradeoff', 'Best'])
    expect(paretoFrontierTrail(frontier.slice(0, 1))).toEqual([])
  })

  it('uses strict thresholds independently of frontier membership', () => {
    expect(meetsParetoTarget(rows[0], 200, 35)).toBe(true)
    expect(meetsParetoTarget(rows[0], 100, 35)).toBe(false)
    expect(meetsParetoTarget(rows[0], 200, 40)).toBe(false)
  })

  it.each([
    { provider: '' }, { cost_usd: 0 }, { cost_usd: -1 }, { cost_usd: Infinity },
    { intelligence: NaN }, { intelligence: 101 }, { intelligence: -1 }, { model: '' },
  ])('rejects unusable points: %j', (change) => {
    expect(() => parseParetoDataset({ ...dataset, models: [{ ...rows[0], ...change }] })).toThrow()
  })

  it('requires a version, valid date, explicit sample flag and nonempty unique model variants', () => {
    for (const change of [{ benchmark_version: '' }, { date: '2026-02-30' }, { sample: undefined }, { models: [] }, { models: [rows[0], rows[0]] }]) {
      expect(() => parseParetoDataset({ ...dataset, ...change })).toThrow()
    }
  })
})

describe('expandSelectedEffortVariants', () => {
  const entry = (id: string, model: string, aa_version = 'v4.2', provider = 'A'): ModelEntry => ({
    id, model, aa_version, provider, score: 50, open_weight: false, released: null, cost_usd: 100,
  })

  it('adds every sibling effort only for selected families in the same version and provider', () => {
    const selected = [entry('a:max', 'Alpha (max)')]
    const all = [
      ...selected,
      entry('a:xhigh', 'Alpha (xhigh)'),
      entry('a:high', 'Alpha (high)'),
      entry('a:other', 'Other (max)'),
      entry('b:xhigh', 'Alpha (xhigh)', 'v4.2', 'B'),
      entry('a:old', 'Alpha (high)', 'v4.1'),
    ]

    expect(expandSelectedEffortVariants(selected, all).map((row) => row.id)).toEqual([
      'a:max', 'a:xhigh', 'a:high',
    ])
  })
})

describe('paretoSnapshotFromModels', () => {
  const entries: ModelEntry[] = [
    { id: 'a:x', model: 'X', score: 50, aa_version: PARETO_SNAPSHOT_AA_VERSION, provider: 'A', open_weight: true, released: null, cost_usd: 300, color: '#112233' },
    { id: 'a:y', model: 'Y', score: 60, aa_version: PARETO_SNAPSHOT_AA_VERSION, provider: 'A', open_weight: false, released: null },
    { id: 'a:x-old', model: 'X', score: 55, aa_version: 'v4.2', provider: 'A', open_weight: true, released: null, cost_usd: 250 },
  ]

  it('keeps only snapshot-version rows carrying a measured cost and maps the chart fields', () => {
    const snapshot = paretoSnapshotFromModels(entries)
    expect(snapshot.sample).toBe(false)
    expect(snapshot.benchmark_version).toBe(PARETO_SNAPSHOT_VERSION)
    expect(snapshot.date).toBe(PARETO_SNAPSHOT_DATE)
    // Y lacks a cost; the v4.2 row of X is a different snapshot.
    expect(snapshot.models.map((point) => point.model)).toEqual(['X'])
    expect(snapshot.models[0]).toEqual({ model: 'X', provider: 'A', intelligence: 50, cost_usd: 300, color: '#112233' })
  })

  it('derives a snapshot for any requested version with its own label and date', () => {
    const snapshot = paretoSnapshotFromModels(entries, 'v4.2', '2026-09-04')
    expect(snapshot.benchmark_version).toBe('Artificial Analysis Intelligence Index v4.2')
    expect(snapshot.date).toBe('2026-09-04')
    expect(snapshot.models).toEqual([{ model: 'X', provider: 'A', intelligence: 55, cost_usd: 250 }])
  })

  it('yields an empty models list for a version with no costed rows', () => {
    // The section renders a notice for this; the import contract's nonempty
    // rule only applies to pasted data.
    const snapshot = paretoSnapshotFromModels(entries, 'v3.0', '2025-12-30')
    expect(snapshot.models).toEqual([])
  })

  it('produces a snapshot that satisfies the import contract', () => {
    expect(() => parseParetoDataset(paretoSnapshotFromModels(entries))).not.toThrow()
  })
})
