import type { DecisionEntry, GpuEntry, HardwareEntry, MachineEntry, MachinePricePoint, ModelEntry, NewsEntry, ProgressEntry, RawDecisionEntry, RawGpuEntry, RawHardwareEntry, RawMachineEntry, RawModelEntry, RawNewsEntry, RawProgressEntry } from './types'

/**
 * Error raised when raw data violates a kernel invariant.
 *
 * Carries the offending index so callers can locate the bad row without
 * weakening the invariant (see /KERNEL/AGENTS.md: never delete or weaken
 * validation criteria without recording the reason).
 */
export class InvariantError extends Error {
  readonly index: number
  readonly invariant: string

  constructor(message: string, index: number, invariant: string) {
    super(message)
    this.name = 'InvariantError'
    this.index = index
    this.invariant = invariant
  }
}

/**
 * Validate and normalize a single raw entry.
 *
 * INV-001: Every model has a provider.
 * Also guards the other required fields so the view layer can stay dumb.
 */
function makeId(...parts: string[]): string {
  return parts.map((part) => part.trim().toLowerCase().replace(/\s+/g, '-')).join(':')
}

function assertModelName(model: unknown, index: number): string {
  if (typeof model !== 'string' || model.trim() === '') {
    throw new InvariantError(
      `Entry at index ${index} has no model name`,
      index,
      'MODEL-NAME',
    )
  }
  return model
}

function assertScore(score: unknown, index: number, model: string, field: string): number {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    throw new InvariantError(
      `Entry at index ${index} ("${model}") has a non-numeric ${field}`,
      index,
      'SCORE-NUMBER',
    )
  }
  return score
}

/** AA index version tag, e.g. "v4.3" (see AA's methodology version history). */
function assertAAVersion(version: unknown, index: number, model: string): string {
  if (typeof version !== 'string' || !/^v\d+(\.\d+)*$/.test(version)) {
    throw new InvariantError(
      `Entry at index ${index} ("${model}") has a missing or malformed aa_version`,
      index,
      'MODEL-AA-VERSION',
    )
  }
  return version
}

/** Strict YYYY-MM-DD real-calendar-date check, shared by news and released. */
function assertISODate(date: unknown, index: number, invariant: string, what: string): string {
  const isIso = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  const parsed = isIso ? new Date(`${date}T00:00:00Z`) : null
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new InvariantError(`${what} at index ${index} has an invalid date`, index, invariant)
  }
  return date as string
}

function normalize(raw: RawModelEntry, index: number): ModelEntry {
  const provider = raw?.provider
  if (typeof provider !== 'string' || provider.trim() === '') {
    throw new InvariantError(
      `INV-001 violated at index ${index}: model "${raw?.model ?? '?'}" has no provider`,
      index,
      'INV-001',
    )
  }
  const model = assertModelName(raw?.model, index)
  const score = assertScore(raw?.intelligence_score, index, model, 'intelligence_score')
  const aa_version = assertAAVersion(raw?.aa_version, index, model)
  const cost = raw?.cost_usd
  if (cost !== undefined && (typeof cost !== 'number' || !Number.isFinite(cost) || cost <= 0)) {
    throw new InvariantError(
      `Entry at index ${index} ("${model}") has an invalid cost_usd`,
      index,
      'MODEL-COST',
    )
  }
  const color = typeof raw?.color === 'string' && raw.color.trim() !== '' ? raw.color : undefined
  const released = raw?.released === undefined || raw?.released === null
    ? null
    : assertISODate(raw.released, index, 'MODEL-RELEASED', `Model entry ("${model}")`)

  return {
    id: makeId(provider, model),
    model,
    score,
    aa_version,
    ...(cost !== undefined ? { cost_usd: cost } : {}),
    provider,
    open_weight: Boolean(raw.open_weight),
    unusable: Boolean(raw.unusable),
    ...(typeof raw.unusable_reason === 'string' && raw.unusable_reason.trim() !== ''
      ? { unusable_reason: raw.unusable_reason }
      : {}),
    released,
    ...(color ? { color } : {}),
  }
}

/**
 * Parse embedded JSON into validated `ModelEntry[]`.
 *
 * Throws `InvariantError` on the first row that violates INV-001 or the
 * structural guards. This is the single gate that upholds the kernel invariant
 * for the rest of the system.
 */
export function parseModelEntries(raw: readonly RawModelEntry[]): ModelEntry[] {
  if (!Array.isArray(raw)) {
    throw new InvariantError('Expected an array of model entries', -1, 'SHAPE')
  }
  return raw.map((entry, index) => normalize(entry, index))
}

function normalizeDecision(raw: RawDecisionEntry, index: number): DecisionEntry {
  const provider = raw?.provider
  if (typeof provider !== 'string' || provider.trim() === '') {
    throw new InvariantError(
      `INV-001 violated at index ${index}: model "${raw?.model ?? '?'}" has no provider`,
      index,
      'INV-001',
    )
  }
  const model = assertModelName(raw?.model, index)
  const score = assertScore(raw?.score, index, model, 'score')
  const aa_version = assertAAVersion(raw?.aa_version, index, model)
  const color = typeof raw?.color === 'string' && raw.color.trim() !== '' ? raw.color : undefined

  return { model, provider, score, aa_version, ...(color ? { color } : {}) }
}

/**
 * Validate embedded Decision Index entries, returned highest score first
 * (the chart's canonical order, like parseNewsEntries returning newest first).
 */
export function parseDecisionEntries(raw: readonly RawDecisionEntry[]): DecisionEntry[] {
  if (!Array.isArray(raw)) {
    throw new InvariantError('Expected an array of decision entries', -1, 'SHAPE')
  }
  return raw.map((entry, index) => normalizeDecision(entry, index)).sort((a, b) => b.score - a.score)
}

function normalizeNews(raw: RawNewsEntry, index: number): NewsEntry {
  const url = raw?.url
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('unsupported protocol')
  } catch {
    throw new InvariantError(`News entry at index ${index} has an invalid URL`, index, 'NEWS-URL')
  }

  const date = assertISODate(raw?.date, index, 'NEWS-DATE', 'News entry')

  return { url, date }
}

/** Validate embedded news links and return a new array ordered newest first. */
export function parseNewsEntries(raw: readonly RawNewsEntry[]): NewsEntry[] {
  if (!Array.isArray(raw)) {
    throw new InvariantError('Expected an array of news entries', -1, 'SHAPE')
  }
  return raw.map((entry, index) => normalizeNews(entry, index)).sort((a, b) => b.date.localeCompare(a.date))
}

function normalizeHardware(raw: RawHardwareEntry, index: number): HardwareEntry {
  const provider = raw?.provider
  if (typeof provider !== 'string' || provider.trim() === '') {
    throw new InvariantError(
      `INV-001 violated at index ${index}: model "${raw?.model ?? '?'}" has no provider`,
      index,
      'INV-001',
    )
  }
  const model = assertModelName(raw?.model, index)
  const total_params = raw?.total_params
  if (typeof total_params !== 'string' || total_params.trim() === '') {
    throw new InvariantError(`Hardware entry at index ${index} has no total_params`, index, 'HARDWARE-PARAMS')
  }
  const iq1_m_gb = typeof raw?.iq1_m_gb === 'number' ? raw.iq1_m_gb : null
  const q2_k_xl_gb = typeof raw?.q2_k_xl_gb === 'number' ? raw.q2_k_xl_gb : null
  const q4_k_xl_gb = typeof raw?.q4_k_xl_gb === 'number' ? raw.q4_k_xl_gb : null
  const url = raw?.url
  if (typeof url !== 'string' || url.trim() === '') {
    throw new InvariantError(`Hardware entry at index ${index} has no url`, index, 'HARDWARE-URL')
  }

  return {
    model,
    provider,
    total_params,
    iq1_m_gb,
    q2_k_xl_gb,
    q4_k_xl_gb,
    ...(typeof raw?.other_format === 'string' && raw.other_format.trim() !== ''
      ? { other_format: raw.other_format }
      : {}),
    ...(typeof raw?.other_size_gb === 'number' ? { other_size_gb: raw.other_size_gb } : {}),
    url,
  }
}

/** Validate embedded HuggingFace hardware entries. */
export function parseHardwareEntries(raw: readonly RawHardwareEntry[]): HardwareEntry[] {
  if (!Array.isArray(raw)) {
    throw new InvariantError('Expected an array of hardware entries', -1, 'SHAPE')
  }
  return raw.map((entry, index) => normalizeHardware(entry, index))
}

function normalizeProgress(raw: RawProgressEntry, index: number): ProgressEntry {
  const provider = raw?.provider
  if (typeof provider !== 'string' || provider.trim() === '') {
    throw new InvariantError(
      `INV-001 violated at index ${index}: model "${raw?.model ?? '?'}" has no provider`,
      index,
      'INV-001',
    )
  }
  const model = assertModelName(raw?.model, index)
  const progress = assertScore(raw?.progress, index, model, 'progress')
  return { model, provider, progress }
}

/** Validate embedded AA Progress Index entries. */
export function parseProgressEntries(raw: readonly RawProgressEntry[]): ProgressEntry[] {
  if (!Array.isArray(raw)) {
    throw new InvariantError('Expected an array of progress entries', -1, 'SHAPE')
  }
  return raw.map((entry, index) => normalizeProgress(entry, index))
}

function normalizeGpu(raw: RawGpuEntry, index: number): GpuEntry {
  const model = assertModelName(raw?.model, index)
  const date = raw?.date
  if (typeof date !== 'string' || date.trim() === '') {
    throw new InvariantError(`GPU entry at index ${index} has no date`, index, 'GPU-DATE')
  }
  const memory = typeof raw?.memory === 'string' && raw.memory.trim() !== '' ? raw.memory : null
  const memory_type = typeof raw?.memory_type === 'string' && raw.memory_type.trim() !== '' ? raw.memory_type : null
  const memory_bandwidth_gbs = typeof raw?.memory_bandwidth_gbs === 'number' ? raw.memory_bandwidth_gbs : null
  const fp16_tflops = typeof raw?.fp16_tflops === 'number' ? raw.fp16_tflops : null

  return { model, date, memory, memory_type, memory_bandwidth_gbs, fp16_tflops }
}

/** Validate embedded GPU hardware-spec entries. */
export function parseGpuEntries(raw: readonly RawGpuEntry[]): GpuEntry[] {
  if (!Array.isArray(raw)) {
    throw new InvariantError('Expected an array of GPU entries', -1, 'SHAPE')
  }
  return raw.map((entry, index) => normalizeGpu(entry, index))
}

function normalizePriceHistory(
  raw: RawMachineEntry['price_history'],
  currentPrice: number | null,
  index: number,
  machine: string,
): MachinePricePoint[] | undefined {
  if (raw === undefined) return undefined
  const invalid = () => new InvariantError(
    `Machine entry at index ${index} ("${machine}") has invalid price_history`,
    index,
    'MACHINE-PRICE-HISTORY',
  )
  if (!Array.isArray(raw) || raw.length < 2) throw invalid()

  let previousDate = ''
  const history = raw.map((point) => {
    if (
      !point ||
      typeof point.date !== 'string' ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(point.date) ||
      point.date <= previousDate ||
      typeof point.price_usd !== 'number' ||
      !Number.isFinite(point.price_usd) ||
      point.price_usd <= 0 ||
      (point.note !== undefined && (typeof point.note !== 'string' || point.note.trim() === '')) ||
      (point.url !== undefined && (typeof point.url !== 'string' || point.url.trim() === ''))
    ) {
      throw invalid()
    }
    previousDate = point.date
    return {
      date: point.date,
      price_usd: point.price_usd,
      ...(point.note !== undefined ? { note: point.note } : {}),
      ...(point.url !== undefined ? { url: point.url } : {}),
    }
  })
  if (currentPrice === null || history[history.length - 1].price_usd !== currentPrice) throw invalid()
  return history
}

function normalizeMachine(raw: RawMachineEntry, index: number): MachineEntry {
  const machine = raw?.machine
  if (typeof machine !== 'string' || machine.trim() === '') {
    throw new InvariantError(`Machine entry at index ${index} has no machine name`, index, 'MACHINE-NAME')
  }
  const chip = raw?.chip
  if (typeof chip !== 'string' || chip.trim() === '') {
    throw new InvariantError(`Machine entry at index ${index} ("${machine}") has no chip`, index, 'MACHINE-CHIP')
  }
  const vram_gb = raw?.vram_gb
  if (typeof vram_gb !== 'number' || Number.isNaN(vram_gb)) {
    throw new InvariantError(`Machine entry at index ${index} ("${machine}") has a non-numeric vram_gb`, index, 'MACHINE-VRAM')
  }
  const url = raw?.url
  if (typeof url !== 'string' || url.trim() === '') {
    throw new InvariantError(`Machine entry at index ${index} ("${machine}") has no url`, index, 'MACHINE-URL')
  }
  const memory_bandwidth_gbs = typeof raw?.memory_bandwidth_gbs === 'number' ? raw.memory_bandwidth_gbs : null
  const price_usd = typeof raw?.price_usd === 'number' ? raw.price_usd : null
  const price_history = normalizePriceHistory(raw?.price_history, price_usd, index, machine)

  return { machine, chip, vram_gb, memory_bandwidth_gbs, price_usd, ...(price_history ? { price_history } : {}), url }
}

/** Validate embedded local-AI machine entries. */
export function parseMachineEntries(raw: readonly RawMachineEntry[]): MachineEntry[] {
  if (!Array.isArray(raw)) {
    throw new InvariantError('Expected an array of machine entries', -1, 'SHAPE')
  }
  return raw.map((entry, index) => normalizeMachine(entry, index))
}
