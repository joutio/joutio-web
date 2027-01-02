import { ClockCounterClockwiseIcon, MagnifyingGlassIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { contentOfPages } from '@joutio/client/core'
import { useHistoryScreen, type HistoryFilters, playerName } from '@joutio/client/player'
import { TabNav } from '@/features/shell'
import { useT, type MessageKey } from '@/lib/i18n'
import { finishedMatches } from '@/shared/match'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useSearchQuery } from '@/shared/use-search-query'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import { Button, EmptyState, FeedFooter, ListRow, ListSummary, MobileSheet, RadioGroup, Screen, SectionHeader, Skeleton } from '@/ui'
import { GameGroups } from './game-groups'
import { errorText } from '@/shared/error'

type HistoryOpponentType = NonNullable<HistoryFilters['opponentType']>
/** Les issues que la feuille propose : une partie terminée (`undefined` : toutes). */
type HistoryOutcome = Extract<NonNullable<HistoryFilters['outcome']>, 'WIN' | 'LOSS' | 'DRAW'>
type HistorySort = Extract<NonNullable<HistoryFilters['sort']>, 'RECENT' | 'OLDEST'>

/** Les filtres de la feuille ; `undefined` : sans filtre. */
type HistoryFilterState = { opponentType?: HistoryOpponentType; outcome?: HistoryOutcome; sort: HistorySort }

const DEFAULT_HISTORY_FILTERS: HistoryFilterState = { sort: 'RECENT' }

const TYPES: readonly { value: HistoryOpponentType | undefined; label: MessageKey }[] = [
  { value: undefined, label: 'history.typeAll' },
  { value: 'HUMAN', label: 'history.typeDuels' },
  { value: 'BOT', label: 'history.typeTraining' },
]
const RESULTS: readonly { value: HistoryOutcome | undefined; label: MessageKey }[] = [
  { value: undefined, label: 'history.resultAll' },
  { value: 'WIN', label: 'history.resultWins' },
  { value: 'LOSS', label: 'history.resultLosses' },
  { value: 'DRAW', label: 'history.resultDraws' },
]
const SORTS: readonly { value: HistorySort; label: MessageKey }[] = [
  { value: 'RECENT', label: 'history.sortRecent' },
  { value: 'OLDEST', label: 'history.sortOldest' },
]

function Options<V>({ title, options, value, onChange }: { title: string; options: readonly { value: V; label: MessageKey }[]; value: V; onChange: (value: V) => void }) {
  const t = useT()
  return (
    <section className="grid gap-3">
      <SectionHeader title={title} />
      <RadioGroup label={title} className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {options.map((option, index) => (
          <ListRow key={option.label} label={t(option.label)} control="radio" on={value === option.value} onToggle={() => onChange(option.value)} last={index === options.length - 1} />
        ))}
      </RadioGroup>
    </section>
  )
}

function Loading() {
  const t = useT()
  return (
    <div className="grid gap-2 px-4 pt-1 pb-8" aria-label={t('history.loading')}>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <Skeleton key={index} shape="row" className="h-16" />
      ))}
    </div>
  )
}

/**
 * Toutes les parties (`design/specs/screens/historique.md`) : recherche d'un sujet ou d'un adversaire dans la barre, filtres Type,
 * Résultat et Tri en feuille, 20 parties par page groupées par jour. `?topicId=` depuis une Fiche sujet,
 * `?opponentId=` depuis une Fiche joueur (sans filtre Type : un entraînement se joue contre un robot). L'écran
 * (`useHistoryScreen`) porte le sujet ou l'adversaire du sous-titre.
 */
export function HistoryPage() {
  const t = useT()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const topicId = params.get('topicId') ?? undefined
  const opponentId = params.get('opponentId') ?? undefined
  const [typed, setTyped, q] = useSearchQuery()
  const [filters, setFilters] = useState<HistoryFilterState>(DEFAULT_HISTORY_FILTERS)
  const [sheetOpen, setSheetOpen] = useState(false)
  const query = useMemo(() => ({ ...filters, ...(q && { q }), topicId, opponentId }), [filters, q, topicId, opponentId])
  const { anchor, toThreshold } = useStickyAnchor()
  useEffect(toThreshold, [query, toThreshold])
  const list = useHistoryScreen(query)
  const games = finishedMatches(contentOfPages(list.data?.pages, (page) => page.matches))
  const first = list.data?.pages[0]
  const failed = list.isError && !list.isFetchNextPageError
  const total = failed ? 0 : (first?.matches.totalElements ?? 0)
  const activeFilters = Number(filters.opponentType !== undefined) + Number(filters.outcome !== undefined)
  // Sans aucune partie, il n'y a rien à chercher ni à filtrer ; la page d'une recherche effacée ne le dit pas encore.
  const none = list.isSuccess && !list.isPlaceholderData && typed === '' && q === '' && activeFilters === 0 && total === 0
  const count = t(total > 1 ? 'history.countMany' : 'history.countOne', { count: total })
  const sortLabel = t(filters.sort === 'OLDEST' ? 'history.sortOldest' : 'history.sortRecent')
  const reset = () => setFilters(DEFAULT_HISTORY_FILTERS)
  const set = <K extends keyof HistoryFilterState>(key: K) => (value: HistoryFilterState[K]) => setFilters((current) => ({ ...current, [key]: value }))
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(topicId ? ROUTES.topic(topicId) : opponentId ? ROUTES.player(opponentId) : ROUTES.me, { replace: true }))

  return (
    <Screen
      back={t(topicId ? 'history.backTopic' : opponentId ? 'history.backPlayer' : 'nav.profile')}
      title={t('history.title')}
      subtitle={first?.topic ? first.topic.name : first?.opponent ? t('history.against', { name: playerName(first.opponent, t) }) : undefined}
      onBack={back}
      intro={<div ref={anchor} />}
      search={
        none
          ? undefined
          : {
              value: typed,
              onChange: setTyped,
              placeholder: t(topicId ? 'history.searchOpponent' : opponentId ? 'history.searchTopic' : 'history.search'),
              label: t('history.searchLabel'),
              filter: { label: t('workshop.sortAndFilter'), badge: activeFilters, onClick: () => setSheetOpen(true) },
            }
      }
      bottomNav={<TabNav active={topicId ? 'topics' : opponentId ? 'social' : 'profile'} />}
      overlay={
        <MobileSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={t('workshop.sortAndFilter')}
          action={
            <Button variant="plain" size="S" onClick={reset}>
              {t('topics.reset')}
            </Button>
          }
          footer={
            <Button full onClick={() => setSheetOpen(false)}>
              {t('history.show', { count })}
            </Button>
          }
        >
          <div className="grid gap-6">
            {!opponentId && <Options title={t('history.type')} options={TYPES} value={filters.opponentType} onChange={set('opponentType')} />}
            <Options title={t('history.result')} options={RESULTS} value={filters.outcome} onChange={set('outcome')} />
            <Options title={t('history.sort')} options={SORTS} value={filters.sort} onChange={set('sort')} />
          </div>
        </MobileSheet>
      }
    >
      {!none && <ListSummary count={count} sort={sortLabel} filters={activeFilters} onSort={() => setSheetOpen(true)} className="px-4 pt-2 pb-3" />}
      {list.isPending ? (
        <Loading />
      ) : failed ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('history.error')}
          description={errorText(list.error)}
          action={
            <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : none ? (
        <EmptyState
          className="flex-1"
          icon={ClockCounterClockwiseIcon}
          title={t(topicId ? 'history.emptyTopic' : opponentId ? 'history.emptyPlayer' : 'history.empty')}
          description={t(topicId ? 'history.emptyTopicText' : 'history.emptyText')}
        />
      ) : games.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={MagnifyingGlassIcon}
          title={t('history.notFound')}
          description={t('history.notFoundText')}
          action={
            <Button
              onClick={() => {
                reset()
                setTyped('')
              }}
            >
              {t('topics.reset')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 px-4 pt-1 pb-8">
          <GameGroups games={games} />
          <FeedFooter {...feedFooterProps(list, (page) => page.matches)} endLabel={t(topicId ? 'history.endTopic' : opponentId ? 'history.endPlayer' : 'history.end')} />
        </div>
      )}
    </Screen>
  )
}
