import { contentOfPages } from '@joutio/client/core'
import { useTitlesScreen, type TitlesFilters } from '@joutio/client/player'
import { MASTERY_TIERS, type MasteryTier } from '@joutio/client/topics'
import { CrownSimpleIcon, MagnifyingGlassIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TabNav } from '@/features/shell'
import { useWearTitle } from '@/features/topic'
import { useLanguageStore, useT, type MessageKey } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useDebounced } from '@/shared/use-debounced'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import { Button, EmptyState, FeedFooter, ListRow, ListSummary, MobileSheet, RadioGroup, Screen, SectionHeader, Skeleton, TitleRow, tokens } from '@/ui'
import { titleLabel } from '../lib/ranks'
import { errorText } from '@/shared/error'

type Sort = NonNullable<TitlesFilters['sort']>
const SORTS: readonly { value: Sort; label: MessageKey }[] = [
  { value: 'RECENT', label: 'titles.sortRecent' },
  { value: 'OLDEST', label: 'titles.sortOldest' },
]

const sameTitle = (a: { topicId: string; tier: string }, b: { topicId: string; tier: string } | null | undefined) =>
  b != null && a.topicId === b.topicId && a.tier === b.tier

/**
 * Tous les titres (`design/specs/screens/titres.md`), comme le mobile : liste à plat des titres débloqués, paginée par le
 * serveur, recherche dans la barre du haut, filtre par rang et tri par date de déblocage. Toucher une ligne porte ou enlève le titre.
 */
export function TitlesPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const [typed, setTyped] = useState('')
  const q = useDebounced(typed.trim())
  const [tier, setTier] = useState<MasteryTier>()
  const [sort, setSort] = useState<Sort>('RECENT')
  const [sheetOpen, setSheetOpen] = useState(false)
  const { anchor, toThreshold } = useStickyAnchor()
  useEffect(toThreshold, [q, tier, sort, toThreshold])
  const titles = useTitlesScreen({ ...(q && { q }), tier, sort })
  const wear = useWearTitle()
  const items = useMemo(() => contentOfPages(titles.data?.pages, (page) => page.titles), [titles.data])
  const first = titles.data?.pages[0]
  const equipped = first?.equipped ?? null
  const failed = titles.isError && !titles.isFetchNextPageError
  const total = failed ? 0 : (first?.titles.totalElements ?? 0)
  const count = t(total > 1 ? 'titles.countMany' : 'titles.countOne', { count: total })
  const filters = tier === undefined ? 0 : 1
  // Sans aucun titre débloqué, il n'y a rien à chercher ni à filtrer ; la page d'une recherche effacée ne le dit pas encore.
  const none = titles.isSuccess && !titles.isPlaceholderData && typed === '' && q === '' && filters === 0 && total === 0
  const sortLabel = t(sort === 'OLDEST' ? 'titles.sortOldest' : 'titles.sortRecent')
  const reset = () => {
    setTier(undefined)
    setSort('RECENT')
  }
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.me, { replace: true }))

  return (
    <Screen
      back={t('nav.profile')}
      title={t('titles.title')}
      onBack={back}
      intro={<div ref={anchor} />}
      search={
        none
          ? undefined
          : { value: typed, onChange: setTyped, placeholder: t('titles.search'), label: t('titles.searchLabel'), filter: { label: t('workshop.sortAndFilter'), badge: filters, onClick: () => setSheetOpen(true) } }
      }
      bottomNav={<TabNav active="profile" />}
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
              {t('titles.show', { count })}
            </Button>
          }
        >
          <div className="grid gap-6">
            <section className="grid gap-3">
              <SectionHeader title={t('titles.rank')} />
              <RadioGroup label={t('titles.rank')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
                {[undefined, ...MASTERY_TIERS].map((item, index) => (
                  <ListRow
                    key={item ?? 'all'}
                    label={item ? tokens.tier[item].label : t('titles.allRanks')}
                    control="radio"
                    on={tier === item}
                    onToggle={() => setTier(item)}
                    last={index === MASTERY_TIERS.length}
                  />
                ))}
              </RadioGroup>
            </section>
            <section className="grid gap-3">
              <SectionHeader title={t('titles.sort')} />
              <RadioGroup label={t('titles.sort')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
                {SORTS.map((option, index) => (
                  <ListRow key={option.value} label={t(option.label)} control="radio" on={sort === option.value} onToggle={() => setSort(option.value)} last={index === SORTS.length - 1} />
                ))}
              </RadioGroup>
            </section>
          </div>
        </MobileSheet>
      }
    >
      {!none && <ListSummary count={count} sort={sortLabel} filters={filters} onSort={() => setSheetOpen(true)} className="px-4 pt-2 pb-3" />}
      {titles.isPending ? (
        <div className="grid gap-2 px-4 pt-1 pb-8" aria-label={t('common.loading')}>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} shape="row" className="h-20" />
          ))}
        </div>
      ) : failed ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('profile.titlesError')}
          description={errorText(titles.error)}
          action={
            <Button loading={titles.isRefetching} onClick={() => void titles.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : none ? (
        <EmptyState className="flex-1" icon={CrownSimpleIcon} title={t('profile.noTitlesTitle')} description={t('profile.noTitlesText')} />
      ) : items.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={MagnifyingGlassIcon}
          title={t('titles.notFound')}
          description={t('titles.notFoundText')}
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
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            {items.map((title, index) => {
              const worn = sameTitle(title, equipped)
              return (
                <TitleRow
                  key={`${title.topicId}:${title.tier}`}
                  tier={title.tier}
                  title={titleLabel(title, language)}
                  topic={title.topic?.name}
                  worn={worn}
                  wearing={(worn && wear.takingOff) || (wear.wearing !== null && sameTitle(title, wear.wearing))}
                  disabled={wear.isPending}
                  onWear={() => {
                    if (!wear.isPending) wear.mutate(worn ? null : { topicId: title.topicId, tier: title.tier })
                  }}
                  last={index === items.length - 1}
                />
              )
            })}
          </div>
          <FeedFooter {...feedFooterProps(titles)} endLabel={t('titles.end')} />
        </div>
      )}
    </Screen>
  )
}
