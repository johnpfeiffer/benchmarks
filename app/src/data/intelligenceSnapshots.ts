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

export const rawIntelligenceWithHistory = [
  ...rawIntelligenceData,
  ...rawHistoricalV502Data,
  ...rawHistoricalV432Data,
  ...rawHistoricalV42Data,
  ...rawHistoricalV411Data,
  ...rawHistoricalV402Data,
  ...rawHistoricalV30Data,
]
