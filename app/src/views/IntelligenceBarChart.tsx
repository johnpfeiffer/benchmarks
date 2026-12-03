import { useId } from 'react'
import { Box, Typography, useTheme } from '@mui/material'
import { BarChart } from '@mui/x-charts/BarChart'

/**
 * Minimal row shape the chart needs. ModelEntry (Intelligence Index) and
 * DecisionEntry (Decision Index) both satisfy it structurally.
 */
export interface BarChartEntry {
  model: string
  provider: string
  score: number
  color?: string
  cost_usd?: number
  /** Maintainer experiential warning: dashed outline, gray hatch stripes, struck label. */
  unusable?: boolean
}

interface IntelligenceBarChartProps {
  /** Entries already sorted by the controller (default: score desc). */
  entries: readonly BarChartEntry[]
  scoreLabel: string
  /** Show each bar's score above the bar. */
  barValues?: boolean
  /**
   * Italicize x-axis labels of rows without a measured cost (AA has no data
   * for them in this version). Default true; indexes with no cost column at
   * all (e.g. the Decision Index) pass false so nothing renders italic.
   */
  italicsForMissingCost?: boolean
}

const PROVIDER_COLORS = {
  anthropic: '#cc785c',
  openai: '#1f1f1f',
  grok: '#736cd3',
  'z ai': '#1c7ff8',
  google: '#34A853',
  deepseek: '#2243e6',
  kimi: '#00B4D8',
  nvidia: '#86b737',
  qwen: '#F54F35',
  cerebras: '#F15929',
} as const

function benchmarkColor(entry: BarChartEntry, fallback: string): string {
  const provider = entry.provider.toLowerCase()
  const model = entry.model.toLowerCase()
  if (provider.includes('anthropic') || model.startsWith('claude')) return PROVIDER_COLORS.anthropic
  if (provider.includes('openai') || model.startsWith('gpt')) return PROVIDER_COLORS.openai
  if (provider.includes('xai') || model.startsWith('grok')) return PROVIDER_COLORS.grok
  if (provider.includes('z ai') || model.startsWith('glm')) return PROVIDER_COLORS['z ai']
  if (provider.includes('google') || model.startsWith('gemini') || model.startsWith('gemma')) return PROVIDER_COLORS.google
  if (provider.includes('deepseek') || model.startsWith('deepseek')) return PROVIDER_COLORS.deepseek
  if (provider.includes('moonshot') || model.startsWith('kimi')) return PROVIDER_COLORS.kimi
  if (provider.includes('nvidia') || model.startsWith('nemotron')) return PROVIDER_COLORS.nvidia
  if (provider.includes('alibaba') || model.startsWith('qwen')) return PROVIDER_COLORS.qwen
  if (provider.includes('cerebras')) return PROVIDER_COLORS.cerebras
  return fallback
}

/**
 * Vertical bar chart of intelligence scores.
 *
 * Pure presentation: it only renders what it is given. The controller is
 * responsible for sorting (default highest on the left, lowest on the right).
 *
 * With many models the chart is given a generous minimum width and placed in a
 * horizontally scrollable container so labels stay readable (per DESIGN.md:
 * provide an obvious way to continue).
 */
export function IntelligenceBarChart({
  entries,
  scoreLabel,
  barValues = false,
  italicsForMissingCost = true,
}: IntelligenceBarChartProps) {
  const theme = useTheme()
  // Instance-unique prefix so multiple charts never share SVG pattern ids.
  const hatchPrefix = `${useId().replace(/:/g, '')}-unusable-hatch`
  const fallbackColor = theme.palette.grey[500]
  // Fit more bars on screen than the original 52px bands while keeping labels readable.
  const chartWidth = Math.max(920, entries.length * 36)
  const chartHeight = 450
  const colorValues = entries.map((entry) => entry.model)
  // Prefer the explicit per-model color from ai.json; fall back to the
  // provider/model-family lookup when a row carries no color.
  const colors = entries.map((entry) => entry.color ?? benchmarkColor(entry, fallbackColor))
  // Rows without a measured total cost are models AA has no data for in this
  // version (e.g. Nemotron and Mistral, which AA stopped re-running): show
  // their x-axis label in italics. MUI X styles every tick label uniformly
  // through tickLabelStyle, so target the no-data bars by band index. Each
  // tick renders as one g.MuiChartsAxis-tickContainer per category in dataset
  // order, so nth-of-type(index + 1) matches the entry's label.
  const noDataTickSx = Object.fromEntries(
    entries.flatMap((entry, index) =>
      italicsForMissingCost && entry.cost_usd == null
        ? [
            [
              `& .MuiChartsAxis-directionX .MuiChartsAxis-tickContainer:nth-of-type(${index + 1}) .MuiChartsAxis-tickLabel`,
              { fontStyle: 'italic' },
            ],
          ]
        : [],
    ),
  )
  // Rows the maintainer flags as unusable in practice despite their scores:
  // strike the x-axis label, dash the warning outline, and fill the bar with
  // gray diagonal hatch stripes over the muted provider color (the same
  // visual language AA uses for pending/estimated models — the measurement
  // is shown, but marked as doubtful). SVG fills cannot be CSS gradients,
  // so each flagged bar gets its own <pattern> in a hidden defs block and
  // the bar's CSS fill references it (same nth-of-type band-index technique
  // as noDataTickSx). The muted base lives inside the pattern, so the old
  // fillOpacity on the bar itself is no longer needed.
  const unusableHatches = entries.flatMap((entry, index) =>
    entry.unusable ? [{ id: `${hatchPrefix}-${index}`, model: entry.model, color: colors[index] }] : [],
  )
  const unusableSx = Object.fromEntries(
    entries.flatMap((entry, index) =>
      entry.unusable
        ? [
            [
              `& .MuiChartsAxis-directionX .MuiChartsAxis-tickContainer:nth-of-type(${index + 1}) .MuiChartsAxis-tickLabel`,
              { textDecoration: 'line-through' },
            ],
            [
              `& .MuiBarElement-root:nth-of-type(${index + 1})`,
              {
                stroke: theme.palette.error.main,
                strokeWidth: 2,
                strokeDasharray: '5 3',
                fill: `url(#${hatchPrefix}-${index})`,
              },
            ],
          ]
        : [],
    ),
  )
  // #AIDEV: Cut empty space at the bottom by starting the y-axis near the lowest score
  const minScore = entries.length > 0 ? Math.min(...entries.map((e) => e.score)) : 0
  const yMin = Math.max(0, Math.floor((minScore - 5) / 5) * 5)
  // Outside bar labels sit inside the plot area's clip path, so a label on
  // the tallest bar is cut off when the axis tops out at exactly that score
  // (seen on Firefox). Keep one 5-point grid step of headroom when labels
  // are on; with labels off, leave the axis max automatic.
  const maxScore = entries.length > 0 ? Math.max(...entries.map((e) => e.score)) : 0
  const yMax = barValues ? Math.min(100, Math.ceil((maxScore + 5) / 5) * 5) : undefined

  return (
    <Box>
      <Box
        sx={{
          width: '100%',
          position: 'relative',
          borderRadius: 1,
        }}
      >
        <Box
          sx={{
            overflowX: 'auto',
            // MUI X v9 hardcodes touch-action: pan-y on its layer
            // container (zoom support), which blocks horizontal touch
            // scrolling of this overflow container on mobile. The chart
            // has no zoom/pan interactions, so restore native panning.
            // Key the override on MuiChartsSurface-root: the layer
            // container always carries that utility class, while its
            // emotion-labeled class (css-*-MuiChartsLayerContainer-root)
            // exists only in non-production builds. A selector keyed on
            // the label silently stops matching in the deployed bundle.
            '& .MuiChartsSurface-root': { touchAction: 'pan-x pan-y' },
          }}
        >
          {/* Gray hatch patterns for maintainer-flagged bars (see unusableSx). */}
          <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
            <defs>
              {unusableHatches.map((hatch) => (
                <pattern
                  key={hatch.id}
                  id={hatch.id}
                  data-unusable-hatch={hatch.model}
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="8" height="8" fill={hatch.color} fillOpacity="0.45" />
                  <rect width="4" height="8" fill={theme.palette.grey[500]} fillOpacity="0.55" />
                </pattern>
              ))}
            </defs>
          </svg>
          {entries.length === 0 ? (
            <Box sx={{ minHeight: 240, display: 'grid', placeItems: 'center', color: 'text.secondary' }}>
              <Typography variant="body2">No models selected</Typography>
            </Box>
          ) : (
            <Box sx={{ width: chartWidth, height: chartHeight }}>
              <BarChart
                dataset={entries as unknown as readonly Record<string, unknown>[]}
                series={[
                  {
                    dataKey: 'score',
                    label: scoreLabel,
                    ...(barValues
                      ? { barLabel: 'value' as const, barLabelPlacement: 'outside' as const }
                      : {}),
                  },
                ]}
                sx={{
                  ...(barValues
                    ? {
                        '& .MuiBarChart-label': {
                          fill: theme.palette.text.secondary,
                          fontSize: 10,
                          fontWeight: 500,
                        },
                      }
                    : {}),
                  '& .MuiChartsGrid-line': {
                    strokeDasharray: '4 4',
                    strokeOpacity: 0.3,
                  },
                  ...noDataTickSx,
                  ...unusableSx,
                }}
                xAxis={[
                  {
                    dataKey: 'model',
                    scaleType: 'band',
                    categoryGapRatio: 0.4,
                    colorMap: {
                      type: 'ordinal',
                      values: colorValues,
                      colors,
                      unknownColor: fallbackColor,
                    },
                    tickLabelStyle: { angle: -35, fontSize: 11, textAnchor: 'end' },
                    tickLabelInterval: () => true,
                    tickLabelMinGap: 0,
                    tickLabelPlacement: 'middle',
                    height: 110,
                    disableTicks: true,
                  },
                ]}
                yAxis={[{ label: scoreLabel, min: yMin, max: yMax, disableTicks: true }]}
                margin={{ left: 60, right: 24, top: 40, bottom: 8 }}
                grid={{ horizontal: true }}
                borderRadius={3}
                hideLegend
              />
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  )
}
