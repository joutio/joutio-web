import { usePlayerRef } from '@joutio/client/profile'
import { MIN_SEARCH_LENGTH, useSuggestions } from '@joutio/client/search'
import { useTopic } from '@joutio/client/topics'
import { ClockCounterClockwiseIcon, MagnifyingGlassIcon, WarningCircleIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT } from '@/lib/i18n'
import { useConnectionStore } from '@/lib/realtime'
import { useUserAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { toCategoryCode, topicName } from '@/shared/topics'
import { useBack } from '@/shared/use-back'
import { useDebounced } from '@/shared/use-debounced'
import { Button, EmptyState, ListRow, PlayerRow, Screen, SearchField, SectionHeader, Skeleton, TopicRow } from '@/ui'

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

/** Un sujet trouvé, composé depuis sa ressource `topic` ; rien s'il a disparu. */
function TopicResult({ topicId, last, onOpen }: { topicId: string; last: boolean; onOpen: (name: string) => void }) {
  const language = useLanguageStore((state) => state.language)
  const topic = useTopic(topicId).data
  if (topic === undefined) return <Skeleton shape="row" />
  if (topic === null) return null
  const name = topicName(topic.names, language)
  return (
    <TopicRow
      title={name}
      official={topic.official}
      category={toCategoryCode(topic.category)}
      pictogram={topic.pictogramUrl ?? undefined}
      image={topic.imageUrl ?? undefined}
      onClick={() => onOpen(name)}
      last={last}
    />
  )
}

/** Un joueur trouvé, composé depuis `profile` et `user-status`. */
function PlayerResult({ userId, last, onOpen }: { userId: string; last: boolean; onOpen: (name: string) => void }) {
  const player = usePlayerRef(userId).data
  const src = useUserAvatar({ userId, avatarOptions: player?.avatarOptions ?? null })
  const identity = usePlayerIdentity()
  if (!player) return <Skeleton shape="row" />
  return <PlayerRow name={player.pseudonym} premium={identity.premium(player, userId)} src={src} chevron onClick={() => onOpen(player.pseudonym)} last={last} />
}

/**
 * Recherche globale (`design/specs/screens/recherche.md`, lab `/screens/recherche?view=compact`) : un champ focalisé à
 * l'ouverture, les récentes (5, sur l'appareil) tant qu'il est vide, puis Sujets et Joueurs dès 2 lettres (250 ms).
 * Toucher un résultat l'ajoute aux récentes et ouvre sa fiche ; Annuler revient à l'écran précédent champ vide.
 */
export function SearchPage() {
  const t = useT()
  const navigate = useNavigate()
  const back = useBack(ROUTES.home)
  const offline = useConnectionStore((state) => state.status) === 'offline'
  const field = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [recents, setRecents] = useState(readRecents)
  const term = useDebounced(query.trim(), 250)
  const searching = term.length >= MIN_SEARCH_LENGTH
  // Hors ligne, rien n'est lu (terme vide : `useSuggestions` ne lance aucune requête).
  const results = useSuggestions(offline ? '' : term)
  const topics = results.data?.topicIds ?? []
  const players = results.data?.playerIds ?? []

  useEffect(() => field.current?.querySelector('input')?.focus(), [])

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
        <div ref={field} className="px-4 py-2">
          <SearchField value={query} onChange={setQuery} placeholder={t('search.placeholder')} label={t('search.label')} onCancel={() => (query ? setQuery('') : back())} active />
        </div>
      }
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
            description={t('home.errorText')}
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
                  {topics.map((topicId, index) => (
                    <TopicResult
                      key={topicId}
                      topicId={topicId}
                      onOpen={(name) => {
                        remember(name)
                        void navigate(ROUTES.topic(topicId))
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
                  {players.map((userId, index) => (
                    <PlayerResult
                      key={userId}
                      userId={userId}
                      onOpen={(name) => {
                        remember(name)
                        void navigate(ROUTES.player(userId))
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
