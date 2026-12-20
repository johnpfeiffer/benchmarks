// The current intelligence ledger plus every frozen per-version archive, in
// one shared list. App.tsx and the acceptance suite both parse THIS list:
// when each kept its own mirrored concatenation, the v5.1 migration added
// ai-2026-12-16.json to App but the acceptance mirror silently dropped the
// whole v5.0.2 snapshot from its expectations.
// ai.json stays the curated current ledger; each ai-YYYY-MM-DD.json is an
// append-only snapshot of one superseded index version.
import rawIntelligenceData from './ai.json'
import rawHistoricalV502Data from './ai-2026-12-16.json'
import rawHistoricalV432Data from './ai-2026-10-27.json'
import rawHistoricalV42Data from './ai-2026-09-04.json'
import rawHistoricalV411Data from './ai-2026-08-11.json'
import rawHistoricalV402Data from './ai-2026-02-19.json'
import rawHistoricalV30Data from './ai-2025-12-30.json'

// Capture date of every archived version (the date in its snapshot
// filename). The Pareto snapshot caption dates each archived version by
// this map — including versions without captured chart images, which
// previously fell back to the CURRENT ledger's read date (so v4.3.2 and
// v5.0.2 both wrongly showed the v5.1 read date). The current version is
// absent here and uses PARETO_SNAPSHOT_DATE instead.
export const INTELLIGENCE_SNAPSHOT_DATES: Readonly<Record<string, string>> = {
  'v5.0.2': '2026-12-16',
  'v4.3.2': '2026-10-27',
  'v4.2': '2026-09-04',
  'v4.1.1': '2026-08-11',
  'v4.0.2': '2026-02-19',
  'v3.0': '2025-12-30',
}

export const rawIntelligenceWithHistory = [
  ...rawIntelligenceData,
  ...rawHistoricalV502Data,
  ...rawHistoricalV432Data,
  ...rawHistoricalV42Data,
  ...rawHistoricalV411Data,
  ...rawHistoricalV402Data,
  ...rawHistoricalV30Data,
]
