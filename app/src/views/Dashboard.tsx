import { useState } from 'react'
import { Box, Container, Link, Typography } from '@mui/material'
import type { DecisionEntry, GpuEntry, HardwareEntry, MachineEntry, ModelEntry, NewsEntry, SelectionOverrides, SortField, SortState } from '../models'
import type { ParetoDataset } from '../models/pareto'
import { IntelligenceBarChart } from './IntelligenceBarChart'
import { ModelTable } from './ModelTable'
import { DecisionModelsDetails } from './DecisionModelsDetails'
import { HISTORICAL_AA_VERSIONS, HistoricalIntelligenceCharts } from './HistoricalIntelligenceCharts'
import { Footer } from './Footer'
import { NewsSection } from './NewsSection'
import { ParetoFrontierSection } from './ParetoFrontierSection'
import { HardwareChart } from './HardwareChart'
import { HardwareTable } from './HardwareTable'
import { GpuTable } from './GpuTable'
import { LocalHardwareTable } from './LocalHardwareTable'
import { SectionMenu } from './SectionMenu'

export interface DataSourceCredit {
  label: string
  href: string
}

interface DashboardProps {
  entries: readonly ModelEntry[]
  intelligenceChartEntries: readonly ModelEntry[]
  /** Decision Index rows of the shown version, highest score first (parser's canonical order). */
  decisionEntries: readonly DecisionEntry[]
  decisionSource: DataSourceCredit
  /** Decision Index versions present in the data, newest first (selector renders when >1). */
  decisionAaVersions?: readonly string[]
  /** The Decision Index version currently shown. */
  decisionAaVersion?: string
  onDecisionAAVersionChange?: (version: string) => void
  /** Index versions present in ai.json, newest first. */
  aaVersions: readonly string[]
  /** The version currently shown in the chart and details table. */
  aaVersion: string
  onAAVersionChange: (version: string) => void
  /** Published Pareto snapshot derived from the selected version's costed rows. */
  paretoDataset: ParetoDataset
  showAllEffortLevels: boolean
  onShowAllEffortLevelsChange: (show: boolean) => void
  sort: SortState
  selectedIds: ReadonlySet<string>
  selectionOverrides: SelectionOverrides
  onSortChange: (field: SortField) => void
  onToggleEntry: (id: string) => void
  openWeightsOnly: boolean
  onToggleOpenWeights: () => void
  /** Providers present in the shown version, alphabetical. */
  providers: readonly string[]
  /** Providers whose rows are selected (empty = no provider filter). */
  providerFilters: ReadonlySet<string>
  onToggleProvider: (provider: string) => void
  news: readonly NewsEntry[]
  hardware: readonly HardwareEntry[]
  hardwareSource: DataSourceCredit
  /** AA Intelligence Index version the hardware table's scores come from. */
  hardwareAaVersion: string
  /** Beyond-Unsloth local-model resources (quant releases, serving recipes). */
  hardwareResources: readonly DataSourceCredit[]
  gpu: readonly GpuEntry[]
  gpuSources: readonly DataSourceCredit[]
  machines: readonly MachineEntry[]
  machineSources: readonly DataSourceCredit[]
  intelligenceSource: DataSourceCredit
  sources: readonly DataSourceCredit[]
}

/**
 * Dashboard layout. Presentation only except one piece of local UI state:
 * whether the historical-charts expander is open, so the chart's predate
 * note can open it. All data flow stays with the controller (App.tsx).
 *
 * Progressive disclosure per DESIGN.md: a summary chart on top, the sortable
 * details table (carrying the index-version selector in its summary)
 * directly below it, then collapsible news, then sources/credit in the
 * footer.
 */
export function Dashboard({
  entries,
  intelligenceChartEntries,
  decisionEntries,
  decisionSource,
  decisionAaVersions,
  decisionAaVersion,
  onDecisionAAVersionChange,
  aaVersions,
  aaVersion,
  onAAVersionChange,
  paretoDataset,
  showAllEffortLevels,
  onShowAllEffortLevelsChange,
  sort,
  selectedIds,
  selectionOverrides,
  onSortChange,
  onToggleEntry,
  openWeightsOnly,
  onToggleOpenWeights,
  providers,
  providerFilters,
  onToggleProvider,
  news,
  hardware,
  hardwareSource,
  hardwareAaVersion,
  hardwareResources,
  gpu,
  gpuSources,
  machines,
  machineSources,
  intelligenceSource,
  sources,
}: DashboardProps) {
  // Local UI state only: lets the chart's predate note open the historical
  // charts section. All data flow stays with the controller.
  const [historicalExpanded, setHistoricalExpanded] = useState(false)
  return (
    <Container maxWidth={false} sx={{ py: 3, px: { xs: 2, md: 3 } }}>
      {/* The page is long; the fixed hamburger is its only navigation. */}
      <SectionMenu />
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          AI Model Benchmarks
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          Best effort on a moving target - your own use cases and evals may differ
        </Typography>
      </Box>

      {/* Decision models lead the page: the newest index, chart plus the
          collapsed Decision Models Details company legend, whose summary
          carries the Decision Index version selector. */}
      <Box component="section" aria-labelledby="decision-index-title" sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
          <Typography id="decision-index-title" variant="h5" component="h2">
            Artificial Analysis Decision Index
          </Typography>
          <Link
            href={decisionSource.href}
            target="_blank"
            rel="noopener noreferrer"
            variant="body2"
            color="text.secondary"
          >
            Source
          </Link>
        </Box>
        <IntelligenceBarChart
          entries={decisionEntries}
          scoreLabel="Decision Index"
          barValues
          italicsForMissingCost={false}
        />
        <Box sx={{ mt: 1 }}>
          <DecisionModelsDetails
            entries={decisionEntries}
            aaVersions={decisionAaVersions}
            aaVersion={decisionAaVersion}
            onAAVersionChange={onDecisionAAVersionChange}
          />
        </Box>
      </Box>

      <Box component="section" aria-labelledby="intelligence-title" sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
          <Typography id="intelligence-title" variant="h5" component="h2">
            Artificial Analysis Intelligence
          </Typography>
          <Link
            href={intelligenceSource.href}
            target="_blank"
            rel="noopener noreferrer"
            variant="body2"
            color="text.secondary"
          >
            Source
          </Link>
        </Box>
        <IntelligenceBarChart
          entries={intelligenceChartEntries}
          scoreLabel="Score"
          barValues
        />
        {HISTORICAL_AA_VERSIONS.includes(aaVersion) && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            <Link href="#historical-aa-title" onClick={() => setHistoricalExpanded(true)}>
              Scores and costs predate the current index version
            </Link>
          </Typography>
        )}
      </Box>

      {/* Model Details sits directly below the chart and is the control
          center: its summary carries the only index-version selector, driving
          both the chart above and the table inside. */}
      <Box component="section" aria-labelledby="details-title" sx={{ mb: 4 }}>
        <ModelTable
          entries={entries}
          aaVersions={aaVersions}
          aaVersion={aaVersion}
          onAAVersionChange={onAAVersionChange}
          sort={sort}
          onSortChange={onSortChange}
          selectedIds={selectedIds}
          selectionOverrides={selectionOverrides}
          onToggleEntry={onToggleEntry}
          title="Model Details"
          openWeightsOnly={openWeightsOnly}
          onToggleOpenWeights={onToggleOpenWeights}
          providers={providers}
          providerFilters={providerFilters}
          onToggleProvider={onToggleProvider}
        />
      </Box>

      <Box sx={{ mb: 4 }}>
        <NewsSection entries={news} />
      </Box>

      <Box sx={{ mb: 4 }}>
        <ParetoFrontierSection
          publishedDataset={paretoDataset}
          showAllEffortLevels={showAllEffortLevels}
          onShowAllEffortLevelsChange={onShowAllEffortLevelsChange}
        />
      </Box>

      <Box sx={{ mb: 5 }}>
        <HistoricalIntelligenceCharts expanded={historicalExpanded} onExpandedChange={setHistoricalExpanded} />
      </Box>

      <Box component="section" aria-labelledby="hardware-title" sx={{ mb: 5 }}>
        <Typography id="hardware-title" variant="h5" component="h2" sx={{ mb: 1 }}>
          HuggingFace Estimated Hardware
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Dynamic quant (UD-IQ1_M, UD-Q2_K_XL, UD-Q4_K_XL) sizes from Unsloth GGUF releases.
          The table also lists other published Unsloth artifact formats; the chart remains UD-only.
        </Typography>
        <HardwareChart entries={hardware} source={hardwareSource} />
        <Box sx={{ mt: 3 }}>
          <HardwareTable entries={hardware} title="Unsloth Open Weight Hosting Sizes" aaVersion={hardwareAaVersion} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2, mb: 0.5 }}>
            Beyond Unsloth — more ways to run local models:
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {hardwareResources.map((src) => (
              <Link key={src.href} href={src.href} target="_blank" rel="noopener noreferrer" variant="body2">
                {src.label}
              </Link>
            ))}
          </Box>
        </Box>
      </Box>

      <Box component="section" aria-labelledby="gpu-title" sx={{ mb: 5 }}>
        <Typography id="gpu-title" variant="h5" component="h2" sx={{ mb: 1 }}>
          Hardware
        </Typography>
        <GpuTable entries={gpu} title="GPU Specifications" />
        <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {gpuSources.map((src) => (
            <Link
              key={src.href}
              href={src.href}
              target="_blank"
              rel="noopener noreferrer"
              variant="body2"
            >
              {src.label}
            </Link>
          ))}
        </Box>
      </Box>

      <Box component="section" aria-labelledby="local-hw-title" sx={{ mb: 5 }}>
        <Typography id="local-hw-title" variant="h5" component="h2" sx={{ mb: 1 }}>
          Local Hardware
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Unified-memory machines that run open-weight models locally. Memory is
          shared between CPU and GPU; selected high-memory configurations are
          shown with their prices. Price-history icons reveal dated, sourced
          changes and identify any previous-generation comparison. The Framework
          DIY Edition price includes the required SSD and CPU fan (~$240).
        </Typography>
        <LocalHardwareTable entries={machines} title="Local AI Machines" />
        <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {machineSources.map((src) => (
            <Link
              key={src.href}
              href={src.href}
              target="_blank"
              rel="noopener noreferrer"
              variant="body2"
            >
              {src.label}
            </Link>
          ))}
        </Box>
      </Box>

      <Footer sources={sources} />
    </Container>
  )
}
