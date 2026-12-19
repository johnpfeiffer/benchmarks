import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MachineEntry } from '../../models'
import { LocalHardwareTable } from '../LocalHardwareTable'

const machine = (overrides: Partial<MachineEntry>): MachineEntry => ({
  machine: 'Test machine',
  chip: 'Test chip',
  vram_gb: 128,
  memory_bandwidth_gbs: 273,
  price_usd: 1000,
  url: 'https://example.com/machine',
  ...overrides,
})

const increased = machine({
  machine: 'Price increased',
  price_usd: 6950,
  price_history: [
    { date: '2025-10', price_usd: 3999, note: 'Launch MSRP', url: 'https://example.com/launch' },
    { date: '2026-02', price_usd: 4699, note: 'MSRP', url: 'https://example.com/february' },
    { date: '2026-10', price_usd: 6950, note: 'Current MSRP, 128GB/4TB', url: 'https://example.com/october' },
  ],
})

const decreased = machine({
  machine: 'Price decreased',
  price_usd: 800,
  price_history: [
    { date: '2026-01', price_usd: 1000 },
    { date: '2026-02', price_usd: 800 },
  ],
})

describe('LocalHardwareTable price history', () => {
  it('shows an increase indicator and the full sourced history on hover', async () => {
    render(<LocalHardwareTable entries={[increased]} title="Local AI Machines" />)
    const indicator = screen.getByRole('button', { name: 'Price history for Price increased' })
    expect(within(indicator).getByTestId('TrendingUpIcon')).toBeInTheDocument()

    fireEvent.mouseOver(indicator)
    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip).toHaveTextContent('Price history')
    expect(tooltip).toHaveTextContent('2025-10')
    expect(tooltip).toHaveTextContent('$3,999')
    expect(tooltip).toHaveTextContent('Launch MSRP')
    expect(tooltip).toHaveTextContent('2026-02')
    expect(tooltip).toHaveTextContent('$4,699')
    expect(tooltip).toHaveTextContent('2026-10')
    expect(tooltip).toHaveTextContent('$6,950')
    expect(tooltip).toHaveTextContent('Current MSRP, 128GB/4TB')
    expect(within(tooltip).getByRole('link', { name: '2025-10' })).toHaveAttribute('href', 'https://example.com/launch')
    expect(within(tooltip).getByRole('link', { name: '2026-02' })).toHaveAttribute('href', 'https://example.com/february')
    expect(within(tooltip).getByRole('link', { name: '2026-10' })).toHaveAttribute('href', 'https://example.com/october')
  })

  it('distinguishes decreases and leaves rows without history unchanged', () => {
    const stable = machine({ machine: 'No published change' })
    render(<LocalHardwareTable entries={[decreased, stable]} title="Local AI Machines" />)

    const decrease = screen.getByRole('button', { name: 'Price history for Price decreased' })
    expect(within(decrease).getByTestId('TrendingDownIcon')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Price history for No published change' })).not.toBeInTheDocument()
  })
})
