/**
 * Domain types for AI model benchmark data.
 *
 * The kernel invariant INV-001 ("Every model has a provider") is enforced at
 * parse time (see parse.ts), so any `ModelEntry` that exists in the system is
 * guaranteed to carry a non-empty provider.
 */

/** A single AI model benchmark row, as embedded in the JSON data. */
export interface RawModelEntry {
  model: string
  intelligence_score: number
  /**
   * Artificial Analysis Intelligence Index version this score was measured
   * under, per AA's methodology version history (e.g. "v4.3"). Required:
   * ai.json keeps one row per model per version so a methodology revision
   * augments history instead of overwriting it.
   */
  aa_version: string
  /**
   * Total USD Artificial Analysis charges to run the Intelligence Index on
   * this model, measured under the same index version as the score. Optional
   * in raw data; must be a positive finite number when present (the Pareto
   * chart's log cost axis cannot plot zero). Omit when AA publishes no
   * precise total.
   */
  cost_usd?: number
  provider: string
  /** Whether the model's weights are openly available. Optional in raw data. */
  open_weight?: boolean
  /**
   * Maintainer flag: the model is unusable in practice despite its measured
   * score (e.g. instruction drift, follow-up-question loops). Visual warning
   * only — the row stays because AA still measures it. Optional in raw data.
   */
  unusable?: boolean
  /** Optional maintainer symptom detail appended to the hover warning (raw data). */
  unusable_reason?: string
  /** Explicit bar color (hex). Optional in raw data; ai.json carries one per row. */
  color?: string
  /**
   * Release date in YYYY-MM-DD format, or null when unknown. Optional in
   * raw data; validated as a strict calendar date when present.
   */
  released?: string | null
}

/** A decision-model row as embedded in decision.json (AA Decision Index). */
export interface RawDecisionEntry {
  model: string
  provider: string
  /** Decision Index score as AA displays it (rounded integer). */
  score: number
  /** Decision Index version the score was measured under (e.g. v2.1). */
  aa_version: string
  /** Explicit bar color (hex) — the creator's brand color. */
  color?: string
}

/** A validated decision-model entry. Exists only when INV-001 holds. */
export interface DecisionEntry {
  model: string
  provider: string
  score: number
  /** Decision Index version the score was measured under. */
  aa_version: string
  /** Bar color from decision.json — the creator's brand color; known intelligence providers carry their ai.json color (synced at data-entry time). */
  color?: string
}

/** A news link as embedded in news.json. */
export interface RawNewsEntry {
  url: string
  /** Publication date in YYYY-MM-DD format. */
  date: string
}

/** A validated news link, sorted by the parser before reaching a view. */
export interface NewsEntry {
  url: string
  date: string
}

/** A HuggingFace hardware-compatibility row as embedded in hardware.json. */
export interface RawHardwareEntry {
  model: string
  provider: string
  /** Total parameter count as a human-readable string, e.g. "264B" or "2.8T". */
  total_params: string
  /** UD-IQ1_M quant size in GB, or null when the quant is not published. */
  iq1_m_gb: number | null
  /** UD-Q2_K_XL quant size in GB, or null when the quant is not published. */
  q2_k_xl_gb: number | null
  /** UD-Q4_K_XL quant size in GB, or null when the quant is not published. */
  q4_k_xl_gb: number | null
  /** Format of a published non-UD artifact, such as mixed-dtype safetensors. */
  other_format?: string
  /** Weight-shard size of the non-UD artifact in SI GB. */
  other_size_gb?: number
  /** HuggingFace model page URL. */
  url: string
}

/** A validated hardware entry. Exists only when INV-001 holds. */
export interface HardwareEntry {
  model: string
  provider: string
  total_params: string
  iq1_m_gb: number | null
  q2_k_xl_gb: number | null
  q4_k_xl_gb: number | null
  other_format?: string
  other_size_gb?: number
  url: string
  /**
   * Artificial Analysis intelligence score, attached by the controller via
   * mergeHardwareIntelligence. Null when the model has no ai.json row.
   */
  intelligence_score?: number | null
  /**
   * AA Progress Index value, attached by mergeHardwareProgress. A separate
   * IRT-linked cross-version metric, never an intelligence_score substitute.
   * Null when AA publishes no Progress value for the model.
   */
  progress?: number | null
}

/** An AA Progress Index row as embedded in progress.json. */
export interface RawProgressEntry {
  model: string
  provider: string
  /** AA Progress Index value (IRT-linked cross-version scale, o3-mini (high) = 220). */
  progress: number
}

/** A validated Progress entry. Exists only when INV-001 holds. */
export interface ProgressEntry {
  model: string
  provider: string
  progress: number
}

/** A GPU hardware-spec row as embedded in gpu.json. */
export interface RawGpuEntry {
  model: string
  /** Release date as YYYY or YYYY-MM string. */
  date: string
  /** Memory description, e.g. "80 GB HBM3e" or "40 HBM2e (80* opt)". */
  memory: string | null
  /** Memory type, e.g. "HBM3e", "GDDR6X". */
  memory_type: string | null
  /** Memory bandwidth in GB/s. */
  memory_bandwidth_gbs: number | null
  /** FP16 tensor TFLOPS. */
  fp16_tflops: number | null
}

/** A validated GPU entry. Exists only when structural guards hold. */
export interface GpuEntry {
  model: string
  date: string
  memory: string | null
  memory_type: string | null
  memory_bandwidth_gbs: number | null
  fp16_tflops: number | null
}

/** One published price observation, dated by month. */
export interface MachinePricePoint {
  /** Observation month in YYYY-MM form. */
  date: string
  price_usd: number
  /** Configuration or pricing context, such as launch MSRP. */
  note?: string
  /** Source for this exact price observation. */
  url?: string
}

/** A local-AI machine row as embedded in machines.json. */
export interface RawMachineEntry {
  machine: string
  chip: string
  /** Unified memory usable by the GPU, in GB. */
  vram_gb: number
  /** Memory bandwidth in GB/s, or null when not published. */
  memory_bandwidth_gbs: number | null
  /** USD price of the configuration with this much memory, or null. */
  price_usd: number | null
  /** Chronological changed-price observations, including the current price last. */
  price_history?: MachinePricePoint[]
  /** Source URL for the configuration and price. */
  url: string
}

/** A validated local-AI machine entry. */
export interface MachineEntry {
  machine: string
  chip: string
  vram_gb: number
  memory_bandwidth_gbs: number | null
  price_usd: number | null
  price_history?: MachinePricePoint[]
  url: string
}

/** A validated model entry. Exists only when INV-001 holds. */
export interface ModelEntry {
  /**
   * Versionless identity (provider:model): rows of the same model under
   * different AA index versions share it, so chart selections survive a
   * version switch. Only one version is ever rendered at a time.
   */
  id: string
  model: string
  /** Primary benchmark score, the "Score" column in the dashboard. */
  score: number
  /** Index version this score was measured under (e.g. "v4.3"). */
  aa_version: string
  /** Total benchmark run cost (USD), same index version as the score. */
  cost_usd?: number
  provider: string
  /** Whether the model's weights are openly available. Always present after parse. */
  open_weight: boolean
  /** Maintainer experiential warning flag; set when flagged. */
  unusable?: boolean
  /** Maintainer symptom detail for the hover warning; set only when provided. */
  unusable_reason?: string
  /** Release date (YYYY-MM-DD), or null when unknown. Always present after parse. */
  released: string | null
  /** Explicit bar color (hex). Set from ai.json. */
  color?: string
}

/** Columns the dashboard table can sort by. */
export type SortField =
  | 'provider'
  | 'released'
  | 'model'
  | 'score'
  | 'cost'

/** Sort direction. */
export type SortDirection = 'asc' | 'desc'

/** A sort request: which field, which way. */
export interface SortState {
  field: SortField
  direction: SortDirection
}
