import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { useState } from 'react'
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, FormControlLabel, Link, Switch, TextField, Typography } from '@mui/material'
import { useParetoDataset } from '../controllers/useParetoDataset'
import type { ParetoDataset } from '../models/pareto'
import paretoDatasetUrl from '../data/pareto.json?url'
import { ParetoChart } from './ParetoChart'
// Public asset, relative to the host-injected <base href="/benchmarks/">.
// A leading slash would bypass that base and request the wrong app's root.
const paretoFrontierUrl = 'images/artificial-analysis-pareto-frontier.png'

interface ParetoFrontierSectionProps {
  /** Published snapshot for the selected version and Intelligence models. */
  publishedDataset: ParetoDataset
  showAllEffortLevels?: boolean
  onShowAllEffortLevelsChange?: (show: boolean) => void
}

/**
 * Interactive comparison with an optional historical reference image. The
 * chart follows the Model Details version and model selections via the
 * published snapshot prop; pasted data overrides it until Reload. Data
 * loading and validation are handled by the controller/domain layers.
 */
export function ParetoFrontierSection({
  publishedDataset,
  showAllEffortLevels = false,
  onShowAllEffortLevelsChange,
}: ParetoFrontierSectionProps) {
  const { dataset, error, importJson, reload } = useParetoDataset(publishedDataset)
  const [json, setJson] = useState('')
  return (
    <Box component="section" aria-labelledby="pareto-title">
      <Accordion disableGutters variant="outlined">
        <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-controls="pareto-content" id="pareto-header">
          <Typography id="pareto-title" variant="h6" component="span">
            Pareto Frontier
          </Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ pt: 0 }}>
          <Typography variant="body2" color="text.secondary">
            Compare intelligence with total benchmark cost. Set your targets to highlight high-intelligence, low-cost models.
          </Typography>
          <FormControlLabel
            sx={{ mt: 1 }}
            control={(
              <Switch
                checked={showAllEffortLevels}
                onChange={(_, checked) => onShowAllEffortLevelsChange?.(checked)}
              />
            )}
            label="Show all effort levels"
          />
          <Typography variant="caption" component="p" color="text.secondary">
            Include every effort variant of the selected models. Each variant uses its own intelligence score and total benchmark cost; variants without a published cost are not plotted.
          </Typography>
          {error && <Alert severity="error" sx={{ my: 2 }}>{error}</Alert>}
          {dataset.models.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ my: 2 }}>
              No total eval costs are published for the selected {dataset.benchmark_version} models, so there is nothing to plot.
            </Typography>
          ) : <>
            {dataset.sample && <Alert severity="info" role="status" sx={{ mt: 2 }}>Sample data — fictional models and values for demonstrating the chart. These are not Artificial Analysis results.</Alert>}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{dataset.benchmark_version} · Snapshot {dataset.date}</Typography>
            <ParetoChart key={`${dataset.date}:${dataset.benchmark_version}:${JSON.stringify(dataset.models)}`} dataset={dataset} />
          </>}
          <Box component="details" sx={{ mt: 2, p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            <Box component="summary" sx={{ cursor: 'pointer' }}>Load chart data</Box>
            <Typography variant="body2" sx={{ my: 1 }}>
              Paste a JSON snapshot with benchmark_version, date, sample, and models. Each model needs model (including effort), provider, intelligence, and cost_usd. Cost is the total benchmark run cost, not token pricing.
            </Typography>
            <Link href={paretoDatasetUrl} download>Download format example JSON (sample data)</Link>
            <TextField label="Chart JSON" multiline minRows={4} maxRows={12} fullWidth value={json}
              onChange={event => setJson(event.target.value)} sx={{ my: 2 }} />
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="outlined" disabled={!json.trim()} onClick={() => importJson(json)}>Apply JSON</Button>
              <Button onClick={reload}>Reload published data</Button>
            </Box>
            <Typography variant="caption" component="p" sx={{ mt: 1 }}>Pasted data is a temporary preview, cleared on page refresh. Reload published data to restore the selected version and models' snapshot.</Typography>
          </Box>
          <Box component="details" sx={{ mt: 2 }}>
          <Box component="summary" sx={{ cursor: 'pointer', mb: 1 }}>Historical reference image</Box>
          <Box
            component="img"
            src={paretoFrontierUrl}
            alt="Artificial Analysis scatter chart of Intelligence Index versus cost to run the benchmark (USD, log scale), with the dotted Pareto frontier line and provider-colored model dots"
            sx={{
              display: 'block',
              width: '100%',
              maxWidth: 1100,
              height: 'auto',
              borderRadius: 1,
            }}
          />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Intelligence Index vs. cost to run the benchmark (USD, log scale); dotted line marks the
            Pareto frontier. Chart:{' '}
            <Link href="https://artificialanalysis.ai/" target="_blank" rel="noopener noreferrer">
              Artificial Analysis
            </Link>
            , captured 2026-08-27.
          </Typography>
          </Box>
        </AccordionDetails>
      </Accordion>
    </Box>
  )
}
