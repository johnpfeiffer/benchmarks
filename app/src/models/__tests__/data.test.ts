import { describe, it, expect } from 'vitest'
import { parseDecisionEntries, parseModelEntries, parseNewsEntries, parseHardwareEntries, parseProgressEntries, parseMachineEntries } from '../parse'
import { mergeHardwareIntelligence, mergeHardwareProgress, modelMatchKey } from '../merge'
import { aaVersionsDesc, filterByAAVersion } from '../version'
import { parseParetoDataset, paretoSnapshotFromModels } from '../pareto'
import rawIntelligenceData from '../../data/ai.json'
import { INTELLIGENCE_SNAPSHOT_DATES } from '../../data/intelligenceSnapshots'
import rawHistoricalV502Data from '../../data/ai-2026-12-16.json'
import rawHistoricalV432Data from '../../data/ai-2026-10-27.json'
import rawHistoricalV42Data from '../../data/ai-2026-09-04.json'
import rawHistoricalV411Data from '../../data/ai-2026-08-11.json'
import rawHistoricalV402Data from '../../data/ai-2026-02-19.json'
import rawHistoricalV30Data from '../../data/ai-2025-12-30.json'
import rawNewsData from '../../data/news.json'
import rawHardwareData from '../../data/hardware.json'
import rawProgressData from '../../data/progress.json'
import rawMachineData from '../../data/machines.json'
import rawDecisionData from '../../data/decision.json'
import rawDecisionV10Data from '../../data/decision-2026-11-04.json'

/**
 * Data-integrity invariants only. This suite used to assert each JSON row's
 * values verbatim — a tautology, since it could only pass by restating the
 * file it had just parsed. Per-row coverage now lives in the acceptance suite
 * (views/__tests__/acceptance.test.tsx), which renders the real data through
 * the UI and checks the listings match. What remains here are the properties
 * neither the parser nor the UI can see: cross-file relationships, ordering
 * and uniqueness conventions, and value-shape invariants.
 */
describe('embedded data integrity', () => {
  const intelligence = parseModelEntries(rawIntelligenceData)
  const news = parseNewsEntries(rawNewsData)
  const hardware = parseHardwareEntries(rawHardwareData)
  const machines = parseMachineEntries(rawMachineData)
  // The newest index version's block: what the dashboard shows by default and
  // what hardware rows merge their scores from.
  const latest = filterByAAVersion(intelligence, aaVersionsDesc(intelligence)[0])

  it('(model, AA version) pairs are unique in ai.json', () => {
    const keys = intelligence.map((entry) => `${entry.aa_version}:${entry.model}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('ai.json groups rows newest AA version block first, score descending within a block', () => {
    // `benchtool ai-add` maintains this; the dashboard's default view and the
    // chart rely on the file order for tie-breaking within a version.
    const blocksInFile = [...new Set(intelligence.map((entry) => entry.aa_version))]
    expect(blocksInFile).toEqual(aaVersionsDesc(intelligence))
    for (const version of blocksInFile) {
      const block = filterByAAVersion(intelligence, version)
      for (let i = 1; i < block.length; i++) {
        expect(block[i].score).toBeLessThanOrEqual(block[i - 1].score)
      }
    }
  })

  it('scores are integers on the 0-100 Intelligence Index scale', () => {
    for (const entry of intelligence) {
      expect(Number.isInteger(entry.score)).toBe(true)
      expect(entry.score).toBeGreaterThanOrEqual(0)
      expect(entry.score).toBeLessThanOrEqual(100)
    }
  })

  it('every ai.json row carries a hex bar color', () => {
    for (const entry of intelligence) {
      expect(entry.color).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('release dates are populated and not in the future', () => {
    // ai.json tracks released models; a future date is a data-entry typo.
    const today = new Date().toISOString().slice(0, 10)
    for (const entry of intelligence) {
      expect(entry.released).not.toBeNull()
      expect(entry.released as string <= today).toBe(true)
    }
  })

  it('derives a valid real Pareto default snapshot from the costed ai.json rows', () => {
    // The chart's default data comes from ai.json; this pins the derivation
    // so a data edit that empties or breaks the snapshot fails here.
    const snapshot = paretoSnapshotFromModels(intelligence)
    expect(snapshot.sample).toBe(false)
    expect(snapshot.models.length).toBeGreaterThanOrEqual(20)
    expect(() => parseParetoDataset(snapshot)).not.toThrow()
  })

  it('news URLs are unique', () => {
    const urls = news.map((entry) => entry.url)
    expect(new Set(urls).size).toBe(urls.length)
  })

  // App.tsx concatenates each historical snapshot with ai.json, so each must
  // satisfy the same per-block conventions: one version, score descending,
  // unique (model, version) pairs, a bar color and a release date on every
  // row, and no (model, version) pair shared with ai.json.
  it.each([
    ['2026-12-16', 'v5.0.2', rawHistoricalV502Data],
    ['2026-10-27', 'v4.3.2', rawHistoricalV432Data],
    ['2026-09-04', 'v4.2', rawHistoricalV42Data],
    ['2026-08-11', 'v4.1.1', rawHistoricalV411Data],
    ['2026-02-19', 'v4.0.2', rawHistoricalV402Data],
    ['2025-12-30', 'v3.0', rawHistoricalV30Data],
  ] as const)('the %s backfill holds only %s rows that meet the ai.json conventions', (date, version, raw) => {
    // The Pareto snapshot caption dates this version by the shared map.
    expect(INTELLIGENCE_SNAPSHOT_DATES[version]).toBe(date)
    const backfill = parseModelEntries(raw)
    expect(backfill.length).toBeGreaterThan(0)
    const keys = backfill.map((entry) => `${entry.aa_version}:${entry.model}`)
    expect(new Set(keys).size).toBe(keys.length)
    for (let i = 0; i < backfill.length; i++) {
      expect(backfill[i].aa_version).toBe(version)
      expect(backfill[i].color).toMatch(/^#[0-9a-f]{6}$/i)
      expect(backfill[i].released).not.toBeNull()
      if (i > 0) expect(backfill[i].score).toBeLessThanOrEqual(backfill[i - 1].score)
    }
    // No (model, version) pair may exist in both files.
    const mainKeys = new Set(intelligence.map((entry) => `${entry.aa_version}:${entry.model}`))
    for (const key of keys) expect(mainKeys.has(key)).toBe(false)
    // The Pareto Frontier follows the version selector, so every backfilled
    // version must yield a usable snapshot (at least two costed rows).
    const snapshot = paretoSnapshotFromModels(backfill, version, date)
    expect(snapshot.models.length).toBeGreaterThanOrEqual(2)
    expect(() => parseParetoDataset(snapshot)).not.toThrow()
  })

  it('machines stay ordered by VRAM descending, one row per machine', () => {
    // Data file is authored largest-first; the table defaults to VRAM desc.
    for (let i = 1; i < machines.length; i++) {
      expect(machines[i].vram_gb).toBeLessThanOrEqual(machines[i - 1].vram_gb)
    }
    const names = machines.map((entry) => entry.machine)
    expect(new Set(names).size).toBe(names.length)
  })

  it('decision.json carries one unique, hex-colored row per decision model', () => {
    const decision = parseDecisionEntries(rawDecisionData.rows)
    const names = decision.map((entry) => entry.model)
    expect(new Set(names).size).toBe(names.length)
    for (const entry of decision) {
      // decision.json mirrors AA's creator colors; every row is expected to
      // carry one so the chart never falls back to a provider guess.
      expect(entry.color).toMatch(/^#[0-9A-Fa-f]{6}$/)
      // The current ledger holds a single index version, matching its metadata.
      expect(entry.aa_version).toBe(rawDecisionData.aa_version)
    }
  })

  it('the decision v1.0 snapshot holds only v1.0 rows that meet the decision.json conventions', () => {
    const backfill = parseDecisionEntries(rawDecisionV10Data.rows)
    expect(backfill.length).toBeGreaterThan(0)
    const names = backfill.map((entry) => entry.model)
    expect(new Set(names).size).toBe(names.length)
    for (const entry of backfill) {
      expect(entry.aa_version).toBe('v1.0')
      expect(entry.color).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
    // File order stays score-descending (the parser re-sorts anyway).
    for (let i = 1; i < rawDecisionV10Data.rows.length; i++) {
      expect(rawDecisionV10Data.rows[i].score).toBeLessThanOrEqual(rawDecisionV10Data.rows[i - 1].score)
    }
    // No (model, version) pair may exist in both files.
    const mainKeys = new Set(parseDecisionEntries(rawDecisionData.rows).map((entry) => `${entry.aa_version}:${entry.model}`))
    for (const entry of backfill) expect(mainKeys.has(`${entry.aa_version}:${entry.model}`)).toBe(false)
  })

  // Independent re-derivation of the size-suffix-only prefix rule: version or
  // variant words ("3.1 Pro", "Flash") make models distinct, so only
  // parameter-size tokens ("550B", "2.4T", "A55B") may differ.
  const SIZE_TOKEN = /^(\d+(\.\d+)?[btm]|a\d+b)$/i
  const sizeOnlyRemainder = (longer: string, shorter: string): boolean => {
    const rest = longer.slice(shorter.length).trim()
    return rest !== '' && rest.split(/\s+/).every((token) => SIZE_TOKEN.test(token))
  }

  it('hardware rows with an AI namesake carry that row\'s intelligence score', () => {
    // Re-derives the expected mapping independently of merge.ts, so a data
    // edit that silently breaks a match (e.g. renaming ai.json's "Nemotron 3
    // Ultra" while hardware.json keeps "Nemotron 3 Ultra 550B") fails here.
    const enriched = mergeHardwareIntelligence(hardware, latest)
    const scoreByKey = new Map(latest.map((entry) => [modelMatchKey(entry.model), entry.score]))
    for (const row of enriched) {
      const key = modelMatchKey(row.model)
      const exact = scoreByKey.get(key)
      if (exact !== undefined) {
        expect(row.intelligence_score).toBe(exact)
        continue
      }
      const prefix = [...scoreByKey.keys()].filter(
        (candidate) =>
          (candidate.startsWith(key) && sizeOnlyRemainder(candidate, key)) ||
          (key.startsWith(candidate) && sizeOnlyRemainder(key, candidate)),
      )
      if (prefix.length === 1) {
        expect(row.intelligence_score).toBe(scoreByKey.get(prefix[0]))
      } else {
        expect(row.intelligence_score).toBeNull()
      }
    }
  })

  it('progress.json rows are unique, positive, descending, and join a hardware row', () => {
    // Progress is a separate IRT-linked metric; its rows must stay joinable
    // to the hardware table or they would render nowhere.
    const progress = parseProgressEntries(rawProgressData)
    const keys = progress.map((entry) => modelMatchKey(entry.model))
    expect(new Set(keys).size).toBe(keys.length)
    for (let i = 0; i < progress.length; i++) {
      expect(progress[i].progress).toBeGreaterThan(0)
      if (i > 0) expect(progress[i].progress).toBeLessThanOrEqual(progress[i - 1].progress)
    }
    const hardwareKeys = hardware.map((entry) => modelMatchKey(entry.model))
    for (const entry of progress) {
      const key = modelMatchKey(entry.model)
      const joined = hardwareKeys.some(
        (hk) =>
          hk === key ||
          (hk.startsWith(key) && sizeOnlyRemainder(hk, key)) ||
          (key.startsWith(hk) && sizeOnlyRemainder(key, hk)),
      )
      expect(joined, `progress.json row "${entry.model}" has no hardware.json namesake`).toBe(true)
    }
    const enriched = mergeHardwareProgress(hardware, progress)
    const progressByKey = new Map(progress.map((entry) => [modelMatchKey(entry.model), entry.progress]))
    for (const row of enriched) {
      const exact = progressByKey.get(modelMatchKey(row.model))
      if (exact !== undefined) expect(row.progress).toBe(exact)
    }
  })

  it('every hardware row carries an AA Progress value, except documented gaps', () => {
    // Maintainer requirement (2026-11-24): the Progress column is the table's
    // calibrated cross-version score, so coverage must stay complete. The
    // allowlist documents models AA has not published a Progress value for;
    // remove entries as AA fills them in.
    const KNOWN_MISSING_PROGRESS = new Set([
      // Inkling 2 Mini (hardware row arrives with PR #83): no record on AA's
      // Progress evaluation page as of 2026-11-24.
      'Inkling 2 Mini',
    ])
    const progress = parseProgressEntries(rawProgressData)
    const enriched = mergeHardwareProgress(hardware, progress)
    for (const row of enriched) {
      if (KNOWN_MISSING_PROGRESS.has(row.model)) continue
      expect(row.progress, `${row.model} has no AA Progress value`).not.toBeNull()
    }
  })
})
