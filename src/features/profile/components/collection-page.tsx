import { ARTICLE_TYPES, filteredCollection, type ArticleSort, type ArticleState, type ArticleType } from '@joutio/client/player'
import { MagnifyingGlassIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { TabNav } from '@/features/shell'
import { useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import { Button, EmptyState, ListRow, ListSummary, MobileSheet, RadioGroup, Screen, SectionHeader, Skeleton } from '@/ui'
import { useCollection } from '../hooks/use-collection'
import { ArticleList } from './article-list'
import { ArticleSheet } from './article-sheet'

const STATES: readonly ArticleState[] = ['ALL', 'EARNED', 'MISSING']
const TYPES: readonly ('ALL' | ArticleType)[] = ['ALL', ...ARTICLE_TYPES]
const SORTS: readonly ArticleSort[] = ['RECENT', 'CLOSEST']

function Choice<Value extends string>({ title, options, value, onChange }: { title: string; options: readonly { value: Value; label: string }[]; value: Value; onChange: (value: Value) => void }) {
  return (
    <section className="grid gap-3">
      <SectionHeader title={title} />
      <RadioGroup label={title} className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {options.map((option, index) => (
          <ListRow key={option.value} label={option.label} control="radio" on={value === option.value} onToggle={() => onChange(option.value)} last={index === options.length - 1} />
        ))}
      </RadioGroup>
    </section>
  )
}

/**
 * Tout le Coffre (`design/specs/screens/coffre.md`), au modèle de Tous les titres. Le serveur sert tout le catalogue d'un coup :
 * recherche, filtres et tri se font sur place.
 */
export function CollectionPage() {
  const t = useT()
  const back = useBack(ROUTES.me)
  const [q, setQ] = useState('')
  const [state, setState] = useState<ArticleState>('ALL')
  const [type, setType] = useState<'ALL' | ArticleType>('ALL')
  const [sort, setSort] = useState<ArticleSort>('RECENT')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { anchor, toThreshold } = useStickyAnchor()
  useEffect(toThreshold, [q, state, type, sort, toThreshold])
  const { screen, articles, sheet, openArticle } = useCollection()
  const items = filteredCollection(articles, { q, state, type: type === 'ALL' ? undefined : type, sort })
  const count = t(items.length > 1 ? 'collection.countMany' : 'collection.countOne', { count: items.length })
  const filters = [state, type].filter((value) => value !== 'ALL').length
  const reset = () => {
    setState('ALL')
    setType('ALL')
    setSort('RECENT')
  }

  return (
    <Screen
      back={t('nav.profile')}
      title={t('collection.title')}
      onBack={back}
      intro={<div ref={anchor} />}
      search={{ value: q, onChange: setQ, placeholder: t('collection.search'), label: t('collection.searchLabel'), filter: { label: t('workshop.sortAndFilter'), badge: filters, onClick: () => setFiltersOpen(true) } }}
      bottomNav={<TabNav active="profile" />}
      overlay={
        <>
          <MobileSheet
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            title={t('workshop.sortAndFilter')}
            action={
              <Button variant="plain" size="S" onClick={reset}>
                {t('topics.reset')}
              </Button>
            }
            footer={
              <Button full onClick={() => setFiltersOpen(false)}>
                {t('titles.show', { count })}
              </Button>
            }
          >
            <div className="grid gap-6">
              <Choice title={t('collection.state')} options={STATES.map((value) => ({ value, label: t(`collection.state.${value}`) }))} value={state} onChange={setState} />
              <Choice title={t('collection.type')} options={TYPES.map((value) => ({ value, label: t(`collection.type.${value}`) }))} value={type} onChange={setType} />
              <Choice title={t('titles.sort')} options={SORTS.map((value) => ({ value, label: t(`collection.sort.${value}`) }))} value={sort} onChange={setSort} />
            </div>
          </MobileSheet>
          <ArticleSheet {...sheet} />
        </>
      }
    >
      <ListSummary count={count} sort={t(`collection.sort.${sort}`)} filters={filters} onSort={() => setFiltersOpen(true)} className="px-4 pt-2 pb-3" />
      {screen.isPending ? (
        <div className="grid gap-2 px-4 pt-1 pb-8" aria-label={t('common.loading')}>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} shape="row" />
          ))}
        </div>
      ) : screen.isError ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('collection.error')}
          description={errorText(screen.error)}
          action={
            <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={MagnifyingGlassIcon}
          title={t('collection.notFound')}
          description={t('titles.notFoundText')}
          action={
            <Button
              onClick={() => {
                reset()
                setQ('')
              }}
            >
              {t('topics.reset')}
            </Button>
          }
        />
      ) : (
        <div className="px-4 pt-1 pb-8">
          <ArticleList articles={items} onOpen={openArticle} />
        </div>
      )}
    </Screen>
  )
}
