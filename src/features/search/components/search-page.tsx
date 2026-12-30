import { useConnectionStatus } from '@joutio/client/core'
import { MIN_SEARCH_LENGTH, useSearchScreen, type PlayerRowItem } from '@joutio/client/player'
import type { TopicItem } from '@joutio/client/topics'
import { ClockCounterClockwiseIcon, MagnifyingGlassIcon, WarningCircleIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TabNav } from '@/features/shell'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useSearchQuery } from '@/shared/use-search-query'
import { Button, EmptyState, ListRow, PlayerRow, Screen, SearchBar, SectionHeader, Skeleton, TopicRow } from '@/ui'
import { errorText } from '@/shared/error'

const MAX_RECENTS = 5
const RECENTS_KEY = 'joutio.search.recents'
const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

const readRecents = (): string[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RECENTS_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENTS) : []
  } catch {
    return []
  }
}
const writeRecents = (recents: readonly string[]) => {
  try {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(recents))
  } catch {
    // Sans stockage, les récentes valent pour la session.
  }
}

/** Un joueur trouvé : l'avatar se calcule par ligne. */
function PlayerResult({ item, last, onOpen }: { item: PlayerRowItem; last: boolean; onOpen: () => void }) {
  const src = usePlayerAvatar(item.player)
  return <PlayerRow name={item.player.pseudonym} premium={item.player.premium} src={src} chevron onClick={onOpen} last={last} />
}

/**
 * Recherche globale (`design/specs/screens/recherche.md`, lab `/screens/recherche?view=compact`) : la barre de recherche
 * ouverte, focalisée à l'ouverture, les récentes (5, sur l'appareil) tant qu'elle est vide, puis Sujets et Joueurs dès 2 lettres
 * (250 ms). Ouverte par la loupe de l'Accueil, ou depuis la recherche de Sujets, dont elle reprend le texte sans ouvrir le
 * clavier. Toucher un résultat l'ajoute aux récentes et ouvre sa fiche.
 */
export function SearchPage() {
  const t = useT()
  const navigate = useNavigate()
  const { state } = useLocation()
  const { from } = (state ?? {}) as { from?: string }
  const tab = from === 'topics' || from === 'social' ? from : 'home'
  const back = useBack(ROUTES[tab])
  const offline = useConnectionStatus() === 'offline'
  const field = useRef<HTMLInputElement>(null)
  const [query, setQuery, term] = useSearchQuery({ delay: 250 })
  // Un texte repris, de Sujets ou d'un rechargement, n'ouvre pas le clavier.
  const [blank] = useState(query === '')
  const [recents, setRecents] = useState(readRecents)
  const searching = term.length >= MIN_SEARCH_LENGTH
  // Hors ligne, rien n'est lu (terme vide : l'écran n'est pas demandé).
  const results = useSearchScreen(offline ? '' : term)
  const topics: TopicItem[] = results.data?.topics ?? []
  const players: PlayerRowItem[] = results.data?.players ?? []

  useLayoutEffect(() => {
    if (blank) field.current?.focus()
  }, [blank])

  const remember = (label: string) => {
    const next = [label, ...recents.filter((item) => item !== label)].slice(0, MAX_RECENTS)
    setRecents(next)
    writeRecents(next)
  }
  const clear = () => {
    setRecents([])
    writeRecents([])
  }

  return (
    <Screen
      header={
        <header className="relative h-[var(--jo-size-top-bar)]">
          <SearchBar open value={query} onChange={setQuery} onClose={back} closeLabel={t('ds.backTo', { back: t(`nav.${tab}`) })} placeholder={t('search.placeholder')} label={t('search.label')} inputRef={field} />
        </header>
      }
      bottomNav={<TabNav active={tab} />}
    >
      <div className="grid gap-6 px-4 pt-2 pb-8">
        {offline ? (
          <EmptyState icon={WifiSlashIcon} title={t('search.offline')} description={t('search.offlineText')} />
        ) : query.trim().length < MIN_SEARCH_LENGTH ? (
          recents.length > 0 ? (
            <section className="grid gap-3">
              <SectionHeader
                title={t('search.recents')}
                action={
                  <Button variant="plain" size="S" onClick={clear}>
                    {t('search.clear')}
                  </Button>
                }
              />
              <div className={CARD}>
                {recents.map((item, index) => (
                  <ListRow key={item} icon={ClockCounterClockwiseIcon} label={item} control="chevron" onClick={() => setQuery(item)} last={index === recents.length - 1} />
                ))}
              </div>
            </section>
          ) : (
            <EmptyState icon={MagnifyingGlassIcon} title={t('search.emptyTitle')} description={t('search.emptyText')} />
          )
        ) : !searching || results.isPending ? (
          <div className="grid gap-3" aria-label={t('common.loading')}>
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} shape="row" />
            ))}
          </div>
        ) : results.isError ? (
          <EmptyState
            icon={WarningCircleIcon}
            title={t('search.error')}
            description={errorText(results.error)}
            action={
              <Button loading={results.isRefetching} onClick={() => void results.refetch()}>
                {t('common.retry')}
              </Button>
            }
          />
        ) : topics.length === 0 && players.length === 0 ? (
          <EmptyState icon={MagnifyingGlassIcon} title={t('search.noResult', { query: term })} description={t('search.noResultText')} />
        ) : (
          <>
            {topics.length > 0 && (
              <section className="grid gap-3">
                <SectionHeader title={t('nav.topics')} />
                <div className={CARD}>
                  {topics.map((topic, index) => (
                    <TopicRow
                      key={topic.topicId}
                      title={topic.name}
                      official={topic.official}
                      category={topic.category}
                      pictogram={topic.pictogramUrl ?? undefined}
                      image={topic.bannerUrl ?? undefined}
                      onClick={() => {
                        remember(topic.name)
                        void navigate(ROUTES.topic(topic.topicId))
                      }}
                      last={index === topics.length - 1}
                    />
                  ))}
                </div>
              </section>
            )}
            {players.length > 0 && (
              <section className="grid gap-3">
                <SectionHeader title={t('search.players')} />
                <div className={CARD}>
                  {players.map((item, index) => (
                    <PlayerResult
                      key={item.player.playerId}
                      item={item}
                      onOpen={() => {
                        remember(item.player.pseudonym)
                        void navigate(ROUTES.player(item.player.playerId))
                      }}
                      last={index === players.length - 1}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </Screen>
  )
}
