import { contentOfPages } from '@joutio/client/core'
import { formatNumber } from '@joutio/client/core/i18n'
import { MIN_SEARCH_LENGTH, useSocialScreen, type PlayerCard, type PlayerRowItem, type SocialSort } from '@joutio/client/player'
import { MagnifyingGlassIcon, SwordIcon, UsersThreeIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { NotificationBell } from '@/features/notifications'
import { useChallengePlayer } from '@/features/play'
import { presenceDot } from '@/features/player'
import { TabNav } from '@/features/shell'
import { TopicPickerSheet } from '@/features/topics'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { SortSheet, type SortOption } from '@/shared/sort-sheet'
import { useSearchQuery } from '@/shared/use-search-query'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, EmptyState, FeedFooter, ListRow, ListSummary, Segmented, PlayerRow, Screen, Skeleton, TabPanel } from '@/ui'
import { errorText } from '@/shared/error'

type Tab = 'following' | 'followers'
type SocialList = ReturnType<typeof useSocialScreen>

const SORTS: readonly SortOption<SocialSort>[] = [
  { value: 'RECENT', label: 'social.sortRecent' },
  { value: 'OLDEST', label: 'social.sortOldest' },
]

function Loading() {
  const t = useT()
  return (
    <div className="grid gap-2 px-4 pt-1 pb-6" aria-label={t('common.loading')}>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <Skeleton key={index} shape="row" className="h-16" />
      ))}
    </div>
  )
}

/** Ligne d'un contact : la ligne ouvre la fiche, l'épée ouvre le choix du sujet. */
function ContactRow({ item, last, onChallenge }: { item: PlayerRowItem; last: boolean; onChallenge: (player: PlayerCard) => void }) {
  const t = useT()
  const navigate = useNavigate()
  const { player, presence } = item
  const src = usePlayerAvatar(player)
  const dot = presenceDot(presence)
  return (
    <PlayerRow
      name={player.pseudonym}
      premium={player.premium}
      src={src}
      presence={dot}
      sub={dot === 'online' ? t('presence.online') : dot === 'ingame' ? t('presence.inGame') : undefined}
      ctaIcon={{ icon: SwordIcon, label: t('social.challengeName', { name: player.pseudonym }), onClick: () => onChallenge(player) }}
      onClick={() => void navigate(ROUTES.player(player.playerId))}
      last={last}
    />
  )
}

function Players({ tab, list, search, sort, onSort, onChallenge }: { tab: Tab; list: SocialList; /** Recherche posée. */ search: string; sort: string; onSort: () => void; onChallenge: (player: PlayerCard) => void }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const players = useMemo(() => contentOfPages(list.data?.pages, (page) => page.players), [list.data])
  if (list.isPending) return <Loading />
  if (list.isError && !list.isFetchNextPageError)
    return (
      <EmptyState
        icon={WarningCircleIcon}
        title={t('social.errorTitle')}
        description={errorText(list.error)}
        action={
          <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
            {t('common.retry')}
          </Button>
        }
      />
    )
  // La recherche de l'écran s'arrête à ses listes : le pont vers la recherche globale, une fois tout parcouru.
  const bridge = search.length >= MIN_SEARCH_LENGTH && (
    <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
      <ListRow icon={MagnifyingGlassIcon} label={t('search.everywhere', { query: search })} control="chevron" onClick={() => void navigate({ pathname: ROUTES.search, search: new URLSearchParams({ q: search }).toString() }, { state: { from: 'social' } })} last />
    </div>
  )
  if (players.length === 0) {
    return search ? (
      <>
        <EmptyState className="flex-1" icon={MagnifyingGlassIcon} title={t('social.noPlayer')} description={t('social.noPlayerText')} />
        {bridge && <div className="px-4 pb-8">{bridge}</div>}
      </>
    ) : (
      <EmptyState
        icon={UsersThreeIcon}
        title={t(tab === 'following' ? 'social.followingEmptyTitle' : 'social.followersEmptyTitle')}
        description={t(tab === 'following' ? 'social.followingEmptyText' : 'social.followersEmptyText')}
      />
    )
  }
  const total = list.data?.pages[0]?.players.totalElements ?? 0
  const one = tab === 'following' ? 'social.followingOne' : 'social.followerOne'
  const many = tab === 'following' ? 'social.followingMany' : 'social.followerMany'
  return (
    <div className="px-4 pt-1 pb-8">
      <ListSummary className="pb-4" count={t(total > 1 ? many : one, { count: formatNumber(total, language) })} sort={sort} onSort={onSort} />
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        {players.map((item, index) => (
          <ContactRow key={item.player.playerId} item={item} onChallenge={onChallenge} last={index === players.length - 1} />
        ))}
      </div>
      {!list.hasNextPage && bridge && <div className="pt-4">{bridge}</div>}
      <FeedFooter className="pt-4" {...feedFooterProps(list)} endLabel={t('social.end')} />
    </div>
  )
}

/**
 * Social (`design/specs/screens/social.md`, lab `/screens/social?view=compact`) : abonnements et abonnés, les plus
 * récemment suivis d'abord ou l'inverse, recherche par pseudonyme dans les deux, et défi par l'épée de chaque ligne. La ligne ouvre la fiche ; on suit depuis la
 * fiche. Le serveur trie et pagine par 20 ; le total est en tête de liste, jamais dans l'onglet.
 */
export function SocialPage() {
  const t = useT()
  const [tab, setTab] = useTabParam<Tab>(['following', 'followers'], 'following')
  const [sort, setSort] = useState<SocialSort>('RECENT')
  const [sortOpen, setSortOpen] = useState(false)
  const [query, setQuery, search] = useSearchQuery()
  const following = useSocialScreen('FOLLOWING', { q: search, sort })
  const followers = useSocialScreen('FOLLOWERS', { q: search, sort })
  const [challenged, setChallenged] = useState<PlayerCard | null>(null)
  const [challengeOpen, setChallengeOpen] = useState(false)
  const [challengeKey, setChallengeKey] = useState(0)
  const challenge = useChallengePlayer()

  const openChallenge = (player: PlayerCard) => {
    setChallenged(player)
    setChallengeKey((key) => key + 1)
    setChallengeOpen(true)
  }
  const sortLabel = t(sort === 'OLDEST' ? 'social.sortOldest' : 'social.sortRecent')
  const pages = (['following', 'followers'] as const).map((value) => ({
    value,
    content: <Players tab={value} list={value === 'following' ? following : followers} search={search} sort={sortLabel} onSort={() => setSortOpen(true)} onChallenge={openChallenge} />,
  }))

  return (
    <Screen
      title={t('nav.social')}
      actions={<NotificationBell />}
      search={{ value: query, onChange: setQuery, placeholder: t('social.search'), label: t('social.search') }}
      bottomNav={<TabNav active="social" />}
      overlay={
        <>
          <SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sorts={SORTS} value={sort} onChange={setSort} />
          <TopicPickerSheet
            key={challengeKey}
            title={t('player.challengeTitle', { name: challenged?.pseudonym ?? '' })}
            subtitle={t('player.pickTopic')}
            open={challengeOpen}
            busy={challenge.isPending}
            onClose={() => setChallengeOpen(false)}
            onPick={(topic) => challenged && challenge.start({ topic, opponent: challenged }, { onSuccess: () => setChallengeOpen(false) })}
          />
        </>
      }
      sticky={
        <div className="grid gap-3 px-4 pt-1 pb-2">
          <Segmented tabs
            label={t('social.tabs')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'following', label: t('social.following') },
              { value: 'followers', label: t('social.followers') },
            ]}
          />
        </div>
      }
    >
      <TabPanel value={tab} pages={pages} />
    </Screen>
  )
}
