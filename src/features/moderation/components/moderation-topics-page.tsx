import { contentOfPages } from '@joutio/client/core'
import { MODERATION_TOPIC_FILTERS, MODERATION_TOPIC_SORTS, moderationTopicSummary, useModerationTopicsScreen } from '@joutio/client/moderation'
import type { TopicCategory } from '@joutio/client/topics'
import { ArrowsDownUpIcon, MagnifyingGlassIcon, ShieldCheckIcon, SlidersHorizontalIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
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
  tokens,
  TopicRow,
} from '@/ui'
import { useTopicFilters, type TopicFilters } from '../hooks/use-topic-filters'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'
const UNIVERSES = Object.keys(tokens.category) as TopicCategory[]

const toggle = (list: TopicCategory[], category: TopicCategory) => (list.includes(category) ? list.filter((item) => item !== category) : [...list, category])

function Loading() {
  const t = useT()
  return (
    <div className={CARD} aria-label={t('common.loading')}>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex min-h-16 items-center gap-3 px-4 py-2">
          <Skeleton shape="card" className="size-11 flex-none rounded-jo-md" />
          <div className="grid flex-1 gap-2">
            <Skeleton width="55%" />
            <Skeleton width="75%" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Univers, tri et sujets affichés : contenu de la feuille Filtres. */
function FiltersForm({ filters, onChange }: { filters: TopicFilters; onChange: (next: Partial<TopicFilters>) => void }) {
  const t = useT()
  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <SectionHeader title={t('topics.universes')} />
        <div className="flex flex-wrap gap-2">
          {UNIVERSES.map((category) => (
            <Chip key={category} selected={filters.categories.includes(category)} onClick={() => onChange({ categories: toggle(filters.categories, category) })}>
              {tokens.category[category].label}
            </Chip>
          ))}
        </div>
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('topics.sortBy')} />
        <RadioGroup label={t('topics.sortBy')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
          {MODERATION_TOPIC_SORTS.map(({ value, label }, index) => (
            <ListRow key={value} label={t(label)} control="radio" on={filters.sort === value} onToggle={() => onChange({ sort: value })} last={index === MODERATION_TOPIC_SORTS.length - 1} />
          ))}
        </RadioGroup>
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.shown')} />
        <RadioGroup label={t('moderation.shown')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
          {MODERATION_TOPIC_FILTERS.map(({ value, label }, index) => (
            <ListRow key={value} label={t(label)} control="radio" on={filters.filter === value} onToggle={() => onChange({ filter: value })} last={index === MODERATION_TOPIC_FILTERS.length - 1} />
          ))}
        </RadioGroup>
      </section>
    </div>
  )
}

/**
 * Modération › Sujets (`design/specs/screens/moderation.md` § 3) : tous les sujets, brouillons compris, avec la
 * recherche, les filtres et le tri de l'onglet Sujets. Une ligne ouvre Mon sujet.
 */
export function ModerationTopicsPage() {
  const t = useT()
  const navigate = useNavigate()
  const back = useBack(ROUTES.moderation)
  const [query, setQuery] = useState('')
  const search = useDebounced(query.trim())
  const { filters, change, reset } = useTopicFilters()
  const { filter, sort, categories } = filters
  const [sheetOpen, setSheetOpen] = useState(false)
  const { anchor, toThreshold } = useStickyAnchor()
  useEffect(toThreshold, [search, filters, toThreshold])

  const list = useModerationTopicsScreen({ q: search || undefined, categories, sort, ...MODERATION_TOPIC_FILTERS.find(({ value }) => value === filter)?.query })
  // Un échec de chargement ou de rafraîchissement remplace la liste ; seul l'échec de la page suivante la garde.
  const failed = list.isError && !list.isFetchNextPageError
  // Un sujet modifié entre deux pages remonte dans l'ordre et peut revenir : une seule ligne par sujet.
  const items = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page).map((item) => [item.topic.topicId, item])).values()], [list.data])

  const count = failed ? 0 : (list.data?.pages[0]?.totalElements ?? 0)
  const countLabel = t(count > 1 ? 'topics.countMany' : 'topics.countOne', { count })
  const sortLabel = t(MODERATION_TOPIC_SORTS.find(({ value }) => value === sort)?.label ?? 'moderation.sortUpdated')

  const content = () => {
    if (list.isPending)
      return (
        <div className="px-4 pt-1 pb-8">
          <Loading />
        </div>
      )
    if (failed)
      return (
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
      )
    // Rien n'attend : ni un autre mot ni d'autres filtres n'y changeraient rien.
    if (items.length === 0 && filter === 'todo' && !search && categories.length === 0)
      return <EmptyState className="flex-1" icon={ShieldCheckIcon} title={t('moderation.todoEmptyTitle')} description={t('moderation.todoEmptyText')} />
    if (items.length === 0)
      return (
        <EmptyState
          className="flex-1"
          icon={MagnifyingGlassIcon}
          title={t('topics.emptyTitle')}
          description={t('topics.emptyText')}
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
      )
    return (
      <div className="px-4 pt-1 pb-8">
        <div className={CARD}>
          {items.map((item, index) => (
            <TopicRow
              key={item.topic.topicId}
              title={item.topic.name}
              official={item.topic.official}
              category={item.topic.category}
              pictogram={item.topic.pictogramUrl ?? undefined}
              image={item.topic.bannerUrl ?? undefined}
              sub={moderationTopicSummary(item, t)}
              badge={item.todo}
              onClick={() => void navigate(ROUTES.myTopic(item.topic.topicId), { state: { from: 'moderation' } })}
              last={index === items.length - 1}
            />
          ))}
        </div>
        <FeedFooter {...feedFooterProps(list)} endLabel={t('topics.end')} />
      </div>
    )
  }

  return (
    <Screen
      back={t('moderation.title')}
      title={t('nav.topics')}
      onBack={back}
      intro={<div ref={anchor} />}
      overlay={
        <MobileSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={t('topics.filters')}
          footer={
            <Button full onClick={() => setSheetOpen(false)}>
              {t('topics.show', { count: countLabel })}
            </Button>
          }
          action={
            <Button variant="plain" size="S" onClick={reset}>
              {t('topics.reset')}
            </Button>
          }
        >
          <FiltersForm filters={filters} onChange={change} />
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
              badge={categories.length + (filter === 'official' ? 0 : 1) || undefined}
              onClick={() => setSheetOpen(true)}
            />
          </div>
        </div>
      }
    >
      <div className="jo-no-scrollbar -my-1.5 flex flex-none gap-2 overflow-x-auto overscroll-x-contain px-4 py-1.5">
        {MODERATION_TOPIC_FILTERS.map(({ value, label }) => (
          <Chip key={value} selected={filter === value} className="flex-none" onClick={() => change({ filter: value })}>
            {t(label)}
          </Chip>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-3">
        <span className="jo-type-callout text-jo-muted">{countLabel}</span>
        <Chip icon={ArrowsDownUpIcon} className="flex-none" onClick={() => setSheetOpen(true)}>
          {sortLabel}
        </Chip>
      </div>
      {content()}
    </Screen>
  )
}
