import { useMemo } from 'react'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableSortLabel,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { providerColorMap } from '../models'
import type { SortField, SortState } from '../models'
import type { ModelEntry, SelectionOverrides } from '../models'

interface ModelTableProps {
  /** Entries already sorted by the controller. */
  entries: readonly ModelEntry[]
  /** Index versions present in the data, newest first. */
  aaVersions: readonly string[]
  /** Index version the rows belong to. */
  aaVersion: string
  /** Called when the summary's version selector is used. */
  onAAVersionChange: (version: string) => void
  sort: SortState
  /** Called when a header is clicked; the controller decides the next state. */
  onSortChange: (field: SortField) => void
  selectedIds: ReadonlySet<string>
  selectionOverrides: SelectionOverrides
  onToggleEntry: (id: string) => void
  title: string
  openWeightsOnly: boolean
  onToggleOpenWeights: () => void
  /** Providers present in the shown version, alphabetical. */
  providers: readonly string[]
  /** Providers currently toggled on (empty = no provider filter). */
  providerFilters: ReadonlySet<string>
  onToggleProvider: (provider: string) => void
}

/** Column config: header label -> domain sort field + cell accessor. */
const COLUMNS: Array<{ label: string; field: SortField; accessor: (e: ModelEntry) => string | number | undefined }> = [
  { label: 'Intelligence', field: 'score', accessor: (e) => e.score },
  { label: 'Model Name', field: 'model', accessor: (e) => e.model },
  { label: 'Provider', field: 'provider', accessor: (e) => e.provider },
  { label: 'Released', field: 'released', accessor: (e) => e.released ?? undefined },
  { label: 'Benchmark cost USD', field: 'cost', accessor: (e) => e.cost_usd },
]

/**
 * Hover explanation for the maintainer's unusable-in-practice flag. The
 * symptom detail is per-model: rows carrying unusable_reason get it appended
 * (the 6.2 wording the maintainer supplied); other flagged rows fall back to
 * the generic warning instead of inheriting another model's symptoms.
 */
export const unusableTitle = (reason?: string) =>
  reason
    ? `Maintainer warning (2026-11-27): unusable in practice — ${reason}`
    : 'Maintainer warning (2026-11-27): unusable in practice despite the benchmark score.'
/** Same USD formatting as the Pareto chart: cents only when they exist. */
const formatCost = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value)

/**
 * Sortable, collapsible table of model benchmarks, collapsed by default (the
 * chart above already summarizes the ranking; per DESIGN.md progressive
 * disclosure).
 *
 * Pure presentation: renders the given (already-sorted) rows and emits header
 * clicks. All sort logic lives in the controller / models layer. The "Open
 * Weights" toggle sits immediately to the right of the title in the accordion
 * summary, followed by one additive/subtractive toggle button per provider
 * present in the shown version; clicking them does not toggle the accordion.
 * Each provider button's outline carries the provider's chart bar color, so
 * the buttons double as the color key for the bar chart above.
 */
export function ModelTable({ entries, aaVersions, aaVersion, onAAVersionChange, sort, onSortChange, selectedIds, selectionOverrides, onToggleEntry, title, openWeightsOnly, onToggleOpenWeights, providers, providerFilters, onToggleProvider }: ModelTableProps) {
  const providerColors = useMemo(() => providerColorMap(entries), [entries])
  const overrideEntries = entries.filter((entry) => selectionOverrides.has(entry.id))
  return (
    <Box>
      <Accordion disableGutters variant="outlined">
        <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-controls="details-content" id="details-header">
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="h6" component="span">
              {title}
            </Typography>
            {aaVersions.length > 1 && (
              // Same ToggleButtonGroup as the chart header's version selector;
              // clicks stay local so the accordion does not toggle.
              <ToggleButtonGroup
                size="small"
                exclusive
                value={aaVersion}
                onClick={(e) => e.stopPropagation()}
                onChange={(_, next) => {
                  // MUI emits null when the selected button is clicked again.
                  if (next !== null) onAAVersionChange(next)
                }}
                aria-label="Intelligence Index version"
              >
                {aaVersions.map((version) => (
                  <ToggleButton key={version} value={version}>
                    {version}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            )}
            <Button
              size="small"
              variant={openWeightsOnly ? 'contained' : 'outlined'}
              color={openWeightsOnly ? 'primary' : 'inherit'}
              aria-pressed={openWeightsOnly}
              onClick={(e) => { e.stopPropagation(); onToggleOpenWeights() }}
              sx={{ textTransform: 'none' }}
            >
              Open Weights
            </Button>
            {providers.length > 0 && (
              // One additive/subtractive toggle per provider in the shown
              // version; clicks stay local so the accordion does not toggle.
              <Box role="group" aria-label="Provider filter" sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                {providers.map((provider) => (
                  <ToggleButton
                    key={provider}
                    size="small"
                    value={provider}
                    selected={providerFilters.has(provider)}
                    onClick={(e) => { e.stopPropagation(); onToggleProvider(provider) }}
                    // The outline is the provider's bar color: an inline
                    // style, not sx, so MUI's selected/hover class styles
                    // never override the color key.
                    style={{ borderColor: providerColors.get(provider) }}
                    sx={{ textTransform: 'none' }}
                  >
                    {provider}
                  </ToggleButton>
                ))}
              </Box>
            )}
            {overrideEntries.length > 0 && (
              <Box
                role="group"
                aria-label="Manual chart selection overrides"
                onClick={(event) => event.stopPropagation()}
                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}
              >
                <Typography variant="caption" color="text.secondary">Manual:</Typography>
                {overrideEntries.map((entry) => {
                  const included = selectionOverrides.get(entry.id) === true
                  return (
                    <Chip
                      key={entry.id}
                      size="small"
                      variant="outlined"
                      color={included ? 'success' : 'default'}
                      label={`${included ? '+' : '−'} ${entry.model}`}
                      title={included
                        ? 'Manually included; preset filters will not hide this model.'
                        : 'Manually excluded; preset filters will not show this model.'}
                    />
                  )
                })}
              </Box>
            )}
          </Box>
        </AccordionSummary>
        <AccordionDetails id="details-content" sx={{ p: 0 }}>
          <TableContainer
            component={Box}
            sx={{ overflowX: 'auto' }}
          >
            <Table size="small" aria-label={title}>
              <TableHead>
                <TableRow>
                  {COLUMNS.map((col) => (
                    <TableCell key={col.field}>
                      <TableSortLabel
                        active={sort.field === col.field}
                        direction={sort.field === col.field ? sort.direction : 'asc'}
                        onClick={() => onSortChange(col.field)}
                      >
                        {col.label}
                      </TableSortLabel>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {entries.map((entry) => {
                  const isSelected = selectedIds.has(entry.id)
                  const visibilityTitle = isSelected
                    ? 'Visible in Intelligence and Pareto charts. Click to hide this model.'
                    : 'Hidden from Intelligence and Pareto charts. Click to show this model.'
                  return (
                    <TableRow
                      key={entry.id}
                      hover
                      sx={{
                        bgcolor: isSelected ? 'inherit' : 'action.disabledBackground',
                        '& .MuiTableCell-root': {
                          color: isSelected ? undefined : 'text.disabled',
                        },
                        '&:hover': {
                          bgcolor: isSelected ? undefined : 'action.disabledBackground',
                        },
                      }}
                    >
                      {COLUMNS.map((col) => (
                        <TableCell key={col.field}>
                          {col.field === 'released' ? (
                            // Release dates render in italics per design; "*"
                            // when the date is unknown. <em> carries the style
                            // semantically and survives in the DOM for tests.
                            <em>{col.accessor(entry) ?? '*'}</em>
                          ) : col.field === 'cost' ? (
                            // Total benchmark run cost in USD; "*" when AA
                            // publishes no precise total for this model.
                            col.accessor(entry) !== undefined ? formatCost(col.accessor(entry) as number) : '*'
                          ) : col.field === 'model' ? (
                            <Button
                              size="small"
                              variant={isSelected ? 'text' : 'contained'}
                              color={isSelected ? 'primary' : 'inherit'}
                              aria-pressed={isSelected}
                              startIcon={isSelected
                                ? <VisibilityIcon fontSize="small" />
                                : <VisibilityOffIcon fontSize="small" />}
                              onClick={() => onToggleEntry(entry.id)}
                              sx={{
                                justifyContent: 'flex-start',
                                maxWidth: '100%',
                                minWidth: 0,
                                textAlign: 'left',
                                textTransform: 'none',
                                whiteSpace: 'normal',
                                opacity: isSelected ? 1 : 0.6,
                              }}
                              // Maintainer's unusable flag: strike the name
                              // (inline style, so tests can assert the DOM).
                              style={{ textDecoration: entry.unusable ? 'line-through' : undefined }}
                              title={[
                                visibilityTitle,
                                entry.unusable ? unusableTitle(entry.unusable_reason) : '',
                              ].filter(Boolean).join(' ')}
                            >
                              {entry.model}
                            </Button>
                          ) : col.field === 'score' && entry.unusable ? (
                            // Dotted-underlined score for maintainer-flagged
                            // unusable models: the number is real, the
                            // warning is about practical usability.
                            <span
                              style={{ textDecoration: 'underline dotted', textUnderlineOffset: '3px' }}
                              title={unusableTitle(entry.unusable_reason)}
                            >
                              {entry.score}
                            </span>
                          ) : (
                            col.accessor(entry) ?? '*'
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <Typography
            variant="caption"
            component="p"
            color="text.secondary"
            sx={{ px: 2, py: 1, m: 0, fontStyle: 'italic' }}
          >
            USD Cost to Run Artificial Analysis Intelligence Index
          </Typography>
        </AccordionDetails>
      </Accordion>
    </Box>
  )
}
