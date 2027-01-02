import { contentOfPages } from '@joutio/client/core'
import { useTopicsScreen, type TopicItem } from '@joutio/client/topics'
import { MagnifyingGlassIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { useDebounced } from '@/shared/use-debounced'
import { Button, EmptyState, FeedFooter, MobileSheet, RandomTopicRow, SearchField, SheetDeferred, Skeleton, TopicRow } from '@/ui'
import { errorText } from '@/shared/error'

export type TopicPickerSheetProps = {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  /** Envoi en cours : les lignes ne répondent plus. */
  busy?: boolean
  onPick: (topic: TopicItem) => void
  /** « Sujet au hasard » en tête, tant que rien n'est cherché. */
  onRandom?: () => void
}

/**
 * Choix d'un sujet en grande feuille (lab `challenge-sheet.tsx`) : recherche fixe, catalogue en `TopicRow` paginé
 * (écran Sujets) et `FeedFooter`. Partagée par « Défier un joueur » et « Créer un salon privé ». La recherche se vide à
 * chaque ouverture ; le catalogue n'est lu que feuille ouverte.
 */
export function TopicPickerSheet({ open, onClose, title, subtitle, busy = false, onPick, onRandom }: TopicPickerSheetProps) {
  const t = useT()
  const [query, setQuery] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setQuery('')
  }
  const search = useDebounced(query.trim(), 250)
  return (
    <MobileSheet open={open} onClose={onClose} title={title} subtitle={subtitle ?? t('player.pickTopic')} tall>
      <div className="grid gap-3">
        <div className="sticky top-0 z-10 bg-jo-surface pb-1">
          <SearchField value={query} onChange={setQuery} placeholder={t('topics.search')} label={t('topics.search')} />
        </div>
        {open && (
          <SheetDeferred fallback={<TopicSkeletons />}>
            <TopicList search={search} busy={busy} onPick={onPick} onRandom={search === '' ? onRandom : undefined} />
          </SheetDeferred>
        )}
      </div>
    </MobileSheet>
  )
}

/** Une seule grille : les lignes en attente gardent le même écart pendant le glissement et pendant la lecture. */
function TopicSkeletons() {
  return (
    <div className="grid gap-3">
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} shape="row" />
      ))}
    </div>
  )
}

function TopicList({ search, busy, onPick, onRandom }: { search: string; busy: boolean; onPick: (topic: TopicItem) => void; onRandom?: () => void }) {
  const t = useT()
  const [picked, setPicked] = useState<string>()
  const topics = useTopicsScreen({ q: search || undefined })
  const list = contentOfPages(topics.data?.pages, (page) => page.topics)
  if (topics.isPending) return <TopicSkeletons />
  if (topics.isError)
    return (
      <EmptyState
        icon={WarningCircleIcon}
        title={t('topics.errorTitle')}
        description={errorText(topics.error)}
        action={
          <Button loading={topics.isRefetching} onClick={() => void topics.refetch()}>
            {t('common.retry')}
          </Button>
        }
      />
    )
  if (list.length === 0) return <EmptyState icon={MagnifyingGlassIcon} title={t('topics.emptyTitle')} description={t('player.noTopicText')} />
  return (
    <>
      <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {onRandom && <RandomTopicRow disabled={busy} onClick={onRandom} />}
        {list.map((topic, index) => (
          <TopicRow
            key={topic.topicId}
            title={topic.name}
            official={topic.official}
            category={topic.category}
            pictogram={topic.pictogramUrl ?? undefined}
            image={topic.bannerUrl ?? undefined}
            loading={busy && picked === topic.topicId}
            onClick={
              busy
                ? undefined
                : () => {
                    setPicked(topic.topicId)
                    onPick(topic)
                  }
            }
            last={index === list.length - 1}
          />
        ))}
      </div>
      <FeedFooter {...feedFooterProps(topics, (page) => page.topics)} endLabel={t('topics.end')} />
    </>
  )
}
