import { useMemo, useState } from 'react'
import {
  Box,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableSortLabel,
  TableRow,
  Typography,
} from '@mui/material'
import type { HardwareEntry } from '../models'

type SortField = 'model' | 'provider' | 'intelligence_score' | 'progress' | 'total_params' | 'iq1_m_gb' | 'q2_k_xl_gb' | 'q4_k_xl_gb' | 'other_format' | 'other_size_gb'
type SortDirection = 'asc' | 'desc'
interface SortState { field: SortField; direction: SortDirection }

const DEFAULT_SORT: SortState = { field: 'intelligence_score', direction: 'desc' }

/** Parse a param string like "264B" or "2.8T" into billions for numeric sorting. */
function paramsInBillions(value: string): number {
  const match = value.match(/^([\d.]+)\s*([TBM])/i)
  if (!match) return 0
  const amount = Number(match[1])
  const suffix = match[2].toUpperCase()
  if (suffix === 'T') return amount * 1000
  if (suffix === 'B') return amount
  if (suffix === 'M') return amount / 1000
  return amount
}

function fieldValue(entry: HardwareEntry, field: SortField): string | number | null {
  switch (field) {
    case 'model': return entry.model
    case 'provider': return entry.provider
    case 'intelligence_score': return entry.intelligence_score ?? null
    case 'progress': return entry.progress ?? null
    case 'total_params': return paramsInBillions(entry.total_params)
    case 'iq1_m_gb': return entry.iq1_m_gb
    case 'q2_k_xl_gb': return entry.q2_k_xl_gb
    case 'q4_k_xl_gb': return entry.q4_k_xl_gb
    case 'other_format': return entry.other_format ?? null
    case 'other_size_gb': return entry.other_size_gb ?? null
  }
}

function compareEntries(field: SortField, direction: SortDirection, a: HardwareEntry, b: HardwareEntry): number {
  const av = fieldValue(a, field)
  const bv = fieldValue(b, field)
  const aNull = av === null
  const bNull = bv === null
  if (aNull && bNull) return 0
  if (aNull) return 1
  if (bNull) return -1
  const sign = direction === 'asc' ? 1 : -1
  return (typeof av === 'number' && typeof bv === 'number'
    ? av - bv
    : String(av).localeCompare(String(bv)) as number) * sign
}

function nextSort(current: SortState, field: SortField): SortState {
  if (current.field === field) {
    return { field, direction: current.direction === 'asc' ? 'desc' : 'asc' }
  }
  return { field, direction: 'asc' }
}

interface HardwareTableProps {
  entries: readonly HardwareEntry[]
  title: string
  /** AA Intelligence Index version the intelligence scores were measured under. */
  aaVersion: string
}

/** Sortable table of Unsloth UD quants and other published artifacts, ordered by intelligence by default. */
export function HardwareTable({ entries, title, aaVersion }: HardwareTableProps) {
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT)

  const columns: Array<{ label: string; field: SortField }> = [
    { label: 'Model', field: 'model' },
    { label: 'Provider', field: 'provider' },
    { label: `Intelligence (${aaVersion})`, field: 'intelligence_score' },
    { label: 'AA Progress', field: 'progress' },
    { label: 'Total Params', field: 'total_params' },
    { label: 'UD-IQ1_M (GB)', field: 'iq1_m_gb' },
    { label: 'UD-Q2_K_XL (GB)', field: 'q2_k_xl_gb' },
    { label: 'UD-Q4_K_XL (GB)', field: 'q4_k_xl_gb' },
    { label: 'Other format', field: 'other_format' },
    { label: 'Other size (GB)', field: 'other_size_gb' },
  ]

  const sorted = useMemo(() => {
    const copy = [...entries]
    copy.sort((a, b) => compareEntries(sort.field, sort.direction, a, b))
    return copy
  }, [entries, sort])

  const handleSortChange = (field: SortField) => {
    setSort((current) => nextSort(current, field))
  }

  return (
    <Box>
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <TableContainer
        component={Box}
        sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, overflowX: 'auto' }}
      >
        <Table size="small" aria-label={title}>
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell key={col.field}>
                  <TableSortLabel
                    active={sort.field === col.field}
                    direction={sort.field === col.field ? sort.direction : 'asc'}
                    onClick={() => handleSortChange(col.field)}
                  >
                    {col.label}
                  </TableSortLabel>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {sorted.map((entry) => (
              <TableRow key={`${entry.provider}:${entry.model}`} hover>
                <TableCell>
                  <Link href={entry.url} target="_blank" rel="noopener noreferrer">
                    {entry.model}
                  </Link>
                </TableCell>
                <TableCell>{entry.provider}</TableCell>
                <TableCell>{entry.intelligence_score ?? '*'}</TableCell>
                <TableCell>{entry.progress ?? '*'}</TableCell>
                <TableCell>{entry.total_params}</TableCell>
                <TableCell>{entry.iq1_m_gb ?? '*'}</TableCell>
                <TableCell>{entry.q2_k_xl_gb ?? '*'}</TableCell>
                <TableCell>{entry.q4_k_xl_gb ?? '*'}</TableCell>
                <TableCell>{entry.other_format ?? '*'}</TableCell>
                <TableCell>{entry.other_size_gb ?? '*'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
        Intelligence scores are measured under AA Intelligence Index {aaVersion} and are comparable only within
        one index version.{' '}
        <Link href="https://artificialanalysis.ai/methodology/progress-index" target="_blank" rel="noopener noreferrer">
          AA Progress
        </Link>{' '}
        is AA&apos;s separate IRT-linked scale for cross-version comparison (anchored at o3-mini (high) = 220),
        a different metric from Intelligence. * = no published value.
      </Typography>
    </Box>
  )
}
