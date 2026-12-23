import type { LeaderboardPeriod, LeaderboardScope } from '@joutio/client/topics'

/** Filtres de « Tous les classements » (`classements.md`), depuis toujours et monde par défaut. */
export type BoardFilters = { period: LeaderboardPeriod; scope: LeaderboardScope }
export const DEFAULT_BOARD_FILTERS: BoardFilters = { period: 'ALL_TIME', scope: 'WORLD' }
