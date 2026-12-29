import { contentOfPages } from '@joutio/client/core'
import { useSessionScreen } from '@joutio/client/account'
import {
  NO_STAFF_TOPIC_FILTER,
  STAFF_TOPIC_STATES,
  staffTopicFilterCount,
  staffTopicQuery,
  useStaffTopicsScreen,
  useTopicsScreen,
  type StaffTopicFilter,
  type StaffTopicItem,
  type TopicCategory,
  type TopicItem,
  type TopicScope,
  type TopicSort,
} from '@joutio/client/topics'
import { ArrowsDownUpIcon, FlagIcon, HeartIcon, MagnifyingGlassIcon, PencilSimpleIcon, SealCheckIcon, ShieldCheckIcon, SlidersHorizontalIcon, SquaresFourIcon, WarningCircleIcon, type Icon } from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import { NotificationBell } from '@/features/notifications'
import { SettingsButton } from '@/features/settings'
import { TabNav } from '@/features/shell'
import { useT, type MessageKey } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useDebounced } from '@/shared/use-debounced'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import {
  Button,
  Chip,
  EmptyState,
  FeedFooter,
  IconButton,
  ListRow,
  MobileSheet,
  RadioGroup,
  Screen,
  SearchField,
  SectionHeader,
  Skeleton,
  TopicTile,
  tokens,
} from '@/ui'
import { useStaffFilter } from '../hooks/use-staff-filter'
import { pageSizeFor } from '../lib/catalogue'
import { errorText } from '@/shared/error'

const UNIVERSES = Object.keys(tokens.category) as TopicCategory[]

/** Tri par défaut du catalogue (`sujets.md` § 5). */
const DEFAULT_SORT: TopicSort = 'POPULAR'

/** « Les plus suivis » = `POPULAR`, « Les plus joués » = `MOST_PLAYED`, « Nouveautés » = `RECENT` (`sujets.md` § 5). */
const SORTS: readonly { value: TopicSort; label: MessageKey }[] = [
  { value: 'POPULAR', label: 'topics.sortPopular' },
  { value: 'MOST_PLAYED', label: 'topics.sortPlayed' },
  { value: 'RECENT', label: 'topics.sortRecent' },
]

/** « Mes thèmes » (`sujets.md` § 2, 2026-11-13) : remplace « Masquer les sujets suivis ». */
const SCOPES: readonly { value: TopicScope; label: MessageKey; icon: Icon }[] = [
  { value: 'ALL', label: 'topics.scopeAll', icon: SquaresFourIcon },
  { value: 'FOLLOWED', label: 'topics.scopeFollowed', icon: HeartIcon },
  { value: 'MINE', label: 'topics.scopeMine', icon: PencilSimpleIcon },
]

const toggle = (list: TopicCategory[], category: TopicCategory) => (list.includes(category) ? list.filter((item) => item !== category) : [...list, category])

type FiltersProps = {
  selected: TopicCategory[]
  onSelected: (selected: TopicCategory[]) => void
  sort: TopicSort
  onSort: (sort: TopicSort) => void
  scope: TopicScope
  onScope: (scope: TopicScope) => void
  /** Staff seulement. */
  staff?: { filter: StaffTopicFilter; onChange: (filter: StaffTopicFilter) => void }
}

/** Ce que le staff ajoute aux filtres des joueurs (`sujets.md`, Staff) ; tout se cumule. */
function StaffFiltersForm({ filter, onChange }: NonNullable<FiltersProps['staff']>) {
  const t = useT()
  return (
    <section className="grid gap-3">
      <SectionHeader title={t('topics.staff')} />
      <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
        <ListRow icon={ShieldCheckIcon} label={t('workshop.todo')} control="toggle" on={filter.todo} onToggle={() => onChange({ ...filter, todo: !filter.todo })} />
        <ListRow icon={FlagIcon} label={t('topics.reported')} control="toggle" on={filter.reported} onToggle={() => onChange({ ...filter, reported: !filter.reported })} />
        <ListRow icon={SealCheckIcon} label={t('topics.official')} control="toggle" on={filter.official} onToggle={() => onChange({ ...filter, official: !filter.official })} last />
      </div>
      <RadioGroup label={t('topics.state')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {STAFF_TOPIC_STATES.map(({ value, label }, index) => (
          <ListRow key={value} label={t(label)} control="radio" on={filter.state === value} onToggle={() => onChange({ ...filter, state: value })} last={index === STAFF_TOPIC_STATES.length - 1} />
        ))}
      </RadioGroup>
    </section>
  )
}

/** Univers, tri et sujets suivis : contenu de la feuille Filtres. */
function TopicFiltersForm({ selected, onSelected, sort, onSort, scope, onScope, staff }: FiltersProps) {
  const t = useT()
  return (
    <div className="grid gap-6">
      {staff && <StaffFiltersForm {...staff} />}
      <section className="grid gap-3">
        <SectionHeader title={t('topics.universes')} />
        <div className="flex flex-wrap gap-2">
          {UNIVERSES.map((category) => (
            <Chip key={category} selected={selected.includes(category)} onClick={() => onSelected(toggle(selected, category))}>
              {tokens.category[category].label}
            </Chip>
          ))}
        </div>
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('topics.sortBy')} />
        <RadioGroup label={t('topics.sortBy')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
          {SORTS.map((option, index) => (
            <ListRow key={option.value} label={t(option.label)} control="radio" on={sort === option.value} onToggle={() => onSort(option.value)} last={index === SORTS.length - 1} />
          ))}
        </RadioGroup>
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('topics.scope')} />
        <RadioGroup label={t('topics.scope')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
          {SCOPES.map((option, index) => (
            <ListRow
              key={option.value}
              icon={option.icon}
              label={t(option.label)}
              control="radio"
              on={scope === option.value}
              onToggle={() => onScope(option.value)}
              last={index === SCOPES.length - 1}
            />
          ))}
        </RadioGroup>
      </section>
    </div>
  )
}

/**
 * Grille adaptative de `TopicTile` (`sujets.md`, 2026-11-12) : colonnes d'au moins 96 px, autant que la largeur en
 * permet — 3 sur téléphone, 5 dans la colonne de 626 px de `WebFrame` —, la place restante répartie entre elles.
 */
const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-x-[var(--jo-space-4)] gap-y-[var(--jo-space-5)] px-4'
/** Mêmes valeurs que `GRID` : gouttières 16 px, écart 12 px, colonne de 96 px au moins. */
const columnsFor = (width: number) => Math.max(1, Math.floor((width - 32 + 12) / (96 + 12)))

/** Colonnes que la grille posera, déduites de la largeur du conteneur avant le premier affichage puis à chaque redimensionnement. */
function useGridColumns(container: RefObject<HTMLElement | null>, fallback = 3) {
  const [columns, setColumns] = useState(fallback)
  useLayoutEffect(() => {
    const element = container.current
    if (!element) return
    const measure = () => setColumns(columnsFor(element.clientWidth))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [container])
  return columns
}

function Loading({ columns }: { columns: number }) {
  const t = useT()
  return (
    <div className={`${GRID} pb-6`} aria-label={t('home.loading')}>
      {Array.from({ length: columns * 3 }, (_, index) => (
        <div key={index} className="grid justify-items-center gap-[var(--jo-space-3)]">
          <Skeleton shape="card" className="size-[var(--jo-space-11)] rounded-jo-md" />
          <div className="grid w-full gap-1">
            <Skeleton />
            <Skeleton width="70%" className="justify-self-center" />
          </div>
        </div>
      ))}
    </div>
  )
}

type ListedTopic = TopicItem & Partial<Pick<StaffTopicItem, 'status' | 'todo' | 'notices'>>

/**
 * Sujets (`design/specs/screens/sujets.md`, lab `/screens/sujets?view=compact`) : barre fixe avec recherche et
 * Filtres, puces d'univers, compteur et tri, grille adaptative de `TopicTile` paginée en rangées pleines (environ 20
 * sujets, `size` multiple du nombre de colonnes). Un changement de largeur qui change les colonnes repart de la
 * première page : la pagination du BFF est indexée par page. Le staff y gère tous les sujets : ses filtres en plus, et ce
 * qui attend sur chaque vignette.
 */
export function TopicsPage() {
  const t = useT()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const search = useDebounced(query.trim())
  const [selected, setSelected] = useState<TopicCategory[]>([])
  const [sort, setSort] = useState<TopicSort>(DEFAULT_SORT)
  const [scope, setScope] = useState<TopicScope>('ALL')
  const staff = useSessionScreen().data?.staff ?? false
  const { filter, change } = useStaffFilter()
  const [sheetOpen, setSheetOpen] = useState(false)
  const { anchor, toThreshold, toTop } = useStickyAnchor()

  useEffect(toThreshold, [search, selected, sort, scope, filter, toThreshold])

  const container = useRef<HTMLDivElement>(null)
  const columns = useGridColumns(container)
  const filters = { q: search || undefined, categories: selected, sort, scope, size: pageSizeFor(columns) }
  const catalog = useTopicsScreen(filters, { enabled: !staff })
  const every = useStaffTopicsScreen({ ...filters, ...staffTopicQuery(filter) }, { enabled: staff })
  const list = staff ? every : catalog
  // Un échec de chargement ou de rafraîchissement remplace la grille ; seul l'échec de la page suivante la garde.
  const failed = list.isError && !list.isFetchNextPageError
  // Un tri à égalité (abonnés, parties) peut renvoyer un même sujet sur deux pages : une seule tuile par sujet.
  const topics = useMemo(() => {
    if (failed) return []
    const found: ListedTopic[] = staff
      ? contentOfPages(every.data?.pages, (page) => page.topics).map(({ topic, status, todo, notices }) => ({ ...topic, status, todo, notices }))
      : contentOfPages(catalog.data?.pages, (page) => page.topics)
    return [...new Map(found.map((topic) => [topic.topicId, topic])).values()]
  }, [staff, every.data, catalog.data, failed])
  // Compteur et univers : portés par l'écran, dans la portée « Mes thèmes » (les univers sans le filtre d'univers).
  const first = list.data?.pages[0]
  const count = first?.topics.totalElements ?? 0
  const quick = (first?.universes ?? []).filter((universe) => universe.count > 0).map((universe) => universe.category)
  const countLabel = (value: number) => t(value > 1 ? 'topics.countMany' : 'topics.countOne', { count: value })
  const sortLabel = t(SORTS.find((option) => option.value === sort)?.label ?? 'topics.sortPopular')
  const empty = list.isSuccess && topics.length === 0
  const reset = () => {
    setSelected([])
    setSort(DEFAULT_SORT)
    setScope('ALL')
    change(NO_STAFF_TOPIC_FILTER)
  }
  // Rien n'attend : ni un autre mot ni d'autres filtres n'y changeraient rien.
  const nothingToDo = staff && (filter.todo || filter.reported) && !search && selected.length === 0 && scope === 'ALL'
  /** Un brouillon ou un sujet fermé n'a pas de fiche publique : le staff l'ouvre dans Mon sujet. */
  const open = ({ topicId, status = 'PUBLISHED' }: ListedTopic) =>
    status === 'PUBLISHED' ? void navigate(ROUTES.topic(topicId)) : void navigate(ROUTES.myTopic(topicId), { state: { from: 'topics' } })

  return (
    <Screen
      title={t('nav.topics')}
      actions={
        <>
          <NotificationBell />
          <SettingsButton from="topics" />
        </>
      }
      bottomNav={<TabNav active="topics" onReselect={toTop} />}
      intro={<div ref={anchor} />}
      overlay={
        <MobileSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={t('topics.filters')}
          footer={
            <Button full onClick={() => setSheetOpen(false)}>
              {t('topics.show', { count: countLabel(count) })}
            </Button>
          }
          action={
            <Button variant="plain" size="S" onClick={reset}>
              {t('topics.reset')}
            </Button>
          }
        >
          <TopicFiltersForm selected={selected} onSelected={setSelected} sort={sort} onSort={setSort} scope={scope} onScope={setScope} staff={staff ? { filter, onChange: change } : undefined} />
        </MobileSheet>
      }
      sticky={
        <div className="jo-search-row px-4 py-2">
          <SearchField value={query} onChange={setQuery} placeholder={t('topics.search')} label={t('topics.search')} onCancel={() => setQuery('')} />
          <div className="jo-search-aside">
            <IconButton
              icon={SlidersHorizontalIcon}
              label={t('topics.filters')}
              variant="gray"
              tone="neutral"
              badge={selected.length + (scope === 'ALL' ? 0 : 1) + (staff ? staffTopicFilterCount(filter) : 0) || undefined}
              onClick={() => setSheetOpen(true)}
            />
          </div>
        </div>
      }
    >
      <div ref={container} className="flex flex-1 flex-col">
        <div className="jo-no-scrollbar -my-1.5 flex flex-none gap-2 overflow-x-auto overscroll-x-contain px-4 py-1.5">
          {staff && (
            <Chip icon={ShieldCheckIcon} selected={filter.todo} className="flex-none" onClick={() => change({ ...filter, todo: !filter.todo })}>
              {t('workshop.todo')}
            </Chip>
          )}
          {staff && (
            <Chip icon={FlagIcon} selected={filter.reported} className="flex-none" onClick={() => change({ ...filter, reported: !filter.reported })}>
              {t('topics.reported')}
            </Chip>
          )}
          <Chip selected={selected.length === 0} className="flex-none" onClick={() => setSelected([])}>
            {t('home.all')}
          </Chip>
          {quick.map((category) => (
            <Chip key={category} selected={selected.includes(category)} className="flex-none" onClick={() => setSelected(toggle(selected, category))}>
              {tokens.category[category].label}
            </Chip>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-3">
          <span className="jo-type-callout text-jo-muted">{countLabel(failed || empty ? 0 : count)}</span>
          <Chip icon={ArrowsDownUpIcon} className="flex-none" onClick={() => setSheetOpen(true)}>
            {sortLabel}
          </Chip>
        </div>
        {list.isPending && <Loading columns={columns} />}
        {failed && (
          <EmptyState
            className="flex-1"
            icon={WarningCircleIcon}
            title={t('topics.errorTitle')}
            description={errorText(list.error)}
            action={
              <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        )}
        {empty && (
          <EmptyState
            className="flex-1"
            icon={nothingToDo ? ShieldCheckIcon : MagnifyingGlassIcon}
            title={t(nothingToDo ? 'moderation.todoEmptyTitle' : 'topics.emptyTitle')}
            description={t(nothingToDo ? (filter.reported ? 'topics.reportedText' : 'topics.todoText') : 'topics.emptyText')}
            action={
              <Button
                onClick={() => {
                  reset()
                  setQuery('')
                }}
              >
                {t('topics.reset')}
              </Button>
            }
          />
        )}
        {topics.length > 0 && (
          <div className={`${GRID} pt-1 pb-8`}>
            {topics.map((topic) => (
              <TopicTile
                key={topic.topicId}
                title={topic.name}
                official={topic.official}
                category={topic.category}
                pictogram={topic.pictogramUrl ?? undefined}
                image={topic.bannerUrl ?? undefined}
                badge={topic.todo}
                reports={topic.notices}
                onClick={() => open(topic)}
              />
            ))}
            <div className="col-span-full">
              <FeedFooter {...feedFooterProps(list)} endLabel={t('topics.end')} />
            </div>
          </div>
        )}
      </div>
    </Screen>
  )
}
