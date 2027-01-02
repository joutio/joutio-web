import type { SocialSection } from '@joutio/client/account'
import { contentOfPages } from '@joutio/client/core'
import { formatNumber } from '@joutio/client/core/i18n'
import { openingSection } from '@joutio/client/game'
import { useShellScreen } from '@joutio/client/home'
import { presenceDot, presenceSub, DEFAULT_SOCIAL_SORT, MIN_SEARCH_LENGTH, SOCIAL_SORTS, useSocialScreen, type PlayerCard, type PlayerRowItem, type SocialSort, type SocialTab } from '@joutio/client/player'
import { MagnifyingGlassIcon, PlusIcon, SwordIcon, UsersThreeIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChallengesTab, RoomsTab, useChallengeList } from '@/features/challenges'
import { useGuest } from '@/features/me'
import { NotificationBell } from '@/features/notifications'
import { useChallengePlayer, useCreatePrivateRoom } from '@/features/play'
import { GuestTab, TabNav } from '@/features/shell'
import { TopicPickerSheet } from '@/features/topics'
import { useLanguageStore, useT, type MessageKey } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES, SOCIAL_SECTIONS } from '@/shared/routes'
import { SortSheet } from '@/shared/sort-sheet'
import { useSearchQuery } from '@/shared/use-search-query'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, Chip, EmptyState, FeedFooter, FloatingButton, ListRow, ListSummary, Segmented, PlayerRow, Screen, Skeleton, TabPanel } from '@/ui'
import { errorText } from '@/shared/error'

type List = 'all' | 'following' | 'followers'

/** Les puces de Joueurs : ce que chacune lit, et ce qu'elle dit vide ou comptée. */
const LISTS = {
  all: { tab: 'ALL', label: 'social.all', one: 'social.playerOne', many: 'social.playerMany', emptyTitle: 'social.allEmptyTitle', emptyText: 'social.allEmptyText' },
  following: { tab: 'FOLLOWING', label: 'social.following', one: 'social.followingOne', many: 'social.followingMany', emptyTitle: 'social.followingEmptyTitle', emptyText: 'social.followingEmptyText' },
  followers: { tab: 'FOLLOWERS', label: 'social.followers', one: 'social.followerOne', many: 'social.followerMany', emptyTitle: 'social.followersEmptyTitle', emptyText: 'social.followersEmptyText' },
} as const satisfies Record<List, { tab: SocialTab } & Record<'label' | 'one' | 'many' | 'emptyTitle' | 'emptyText', MessageKey>>
const LIST_KEYS = Object.keys(LISTS) as List[]

const SECTION_LABELS: Record<SocialSection, MessageKey> = { challenges: 'nav.challenges', rooms: 'challenges.rooms', players: 'social.players' }

type SocialList = ReturnType<typeof useSocialScreen>

function Loading({ section }: { section: SocialSection }) {
  const t = useT()
  const players = section === 'players'
  return (
    <div className="grid gap-2 px-4 pt-1 pb-6" aria-label={t('common.loading')}>
      {Array.from({ length: players ? 6 : 4 }, (_, index) => (
        <Skeleton key={index} shape={players ? 'row' : 'card'} className={players ? 'h-16' : 'h-28'} />
      ))}
    </div>
  )
}

/** Un onglet en échec : ce qui manque, et de quoi le relire. */
function Failed({ title, query }: { title: string; query: { error: unknown; isRefetching: boolean; refetch: () => unknown } }) {
  const t = useT()
  return (
    <EmptyState
      icon={WarningCircleIcon}
      title={title}
      description={errorText(query.error)}
      action={
        <Button loading={query.isRefetching} onClick={() => void query.refetch()}>
          {t('common.retry')}
        </Button>
      }
    />
  )
}

/** Ligne d'un contact : la ligne ouvre la fiche, l'épée ouvre le choix du sujet. */
function ContactRow({ item, last, onChallenge }: { item: PlayerRowItem; last: boolean; onChallenge: (player: PlayerCard) => void }) {
  const t = useT()
  const navigate = useNavigate()
  const { player, presence } = item
  const src = usePlayerAvatar(player)
  return (
    <PlayerRow
      name={player.pseudonym}
      premium={player.premium}
      src={src}
      presence={presenceDot(presence)}
      sub={presenceSub(item, t)}
      ctaIcon={{ icon: SwordIcon, label: t('social.challengeName', { name: player.pseudonym }), onClick: () => onChallenge(player) }}
      onClick={() => void navigate(ROUTES.player(player.playerId))}
      last={last}
    />
  )
}

function Players({ kind, list, search, sort, onSort, onChallenge }: { kind: List; list: SocialList; /** Recherche posée. */ search: string; sort: string; onSort: () => void; onChallenge: (player: PlayerCard) => void }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const players = useMemo(() => contentOfPages(list.data?.pages, (page) => page.players), [list.data])
  if (list.isPending) return <Loading section="players" />
  if (list.isError && !list.isFetchNextPageError) return <Failed title={t('social.errorTitle')} query={list} />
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
      <EmptyState icon={UsersThreeIcon} title={t(LISTS[kind].emptyTitle)} description={t(LISTS[kind].emptyText)} />
    )
  }
  const total = list.data?.pages[0]?.players.totalElements ?? 0
  return (
    <div className="px-4 pt-1 pb-8">
      <ListSummary className="pb-4" count={t(total > 1 ? LISTS[kind].many : LISTS[kind].one, { count: formatNumber(total, language) })} sort={sort} onSort={onSort} />
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        {players.map((item, index) => (
          <ContactRow key={item.player.playerId} item={item} onChallenge={onChallenge} last={index === players.length - 1} />
        ))}
      </div>
      {!list.hasNextPage && bridge && <div className="pt-4">{bridge}</div>}
      <FeedFooter className="pt-4" {...feedFooterProps(list, (page) => page.players)} endLabel={t('social.end')} />
    </div>
  )
}

/** Social ; un invité n'y a personne : l'onglet dit ce qu'un compte lui apporterait, sans rien lire. */
export function SocialPage() {
  const askAccount = useGuest()
  return askAccount ? <GuestTab tab="social" onAsk={askAccount} /> : <MemberSocial />
}

/**
 * Social (`design/specs/screens/social.md`, lab `/screens/social`) : Défis, Salons et Joueurs. Sans onglet dans l'adresse, il ouvre
 * celui où quelque chose attend le joueur (`openingSection`), choisi une fois pour toutes. Joueurs : tous, abonnements ou abonnés, en
 * ligne d'abord ou par date, recherche par pseudonyme, et défi par l'épée de chaque ligne ; on suit depuis la fiche.
 */
function MemberSocial() {
  const t = useT()
  const challenges = useChallengeList()
  const waiting = useShellScreen().data?.challengesBadge
  const [opened, setOpened] = useState<SocialSection | null>(null)
  const first = challenges.screen.data?.pages[0]
  if (!opened && first) setOpened(openingSection(first))
  const [asked, setSection] = useTabParam(SOCIAL_SECTIONS, null)
  // Avant la lecture, la pastille de l'onglet dit déjà si quelque chose attend.
  const section = asked ?? opened ?? (waiting === 0 ? 'players' : 'challenges')

  const [kind, setKind] = useTabParam<List>(LIST_KEYS, 'all', 'list')
  const [sort, setSort] = useState<SocialSort>(DEFAULT_SOCIAL_SORT)
  const [sortOpen, setSortOpen] = useState(false)
  const [query, setQuery, search] = useSearchQuery()
  const players = useSocialScreen(LISTS[kind].tab, { q: search, sort, enabled: section === 'players' })

  const createRoom = useCreatePrivateRoom()
  const [roomOpen, setRoomOpen] = useState(false)
  const [challenged, setChallenged] = useState<PlayerCard | null>(null)
  const [challengeOpen, setChallengeOpen] = useState(false)
  const [challengeKey, setChallengeKey] = useState(0)
  const challenge = useChallengePlayer()

  const openChallenge = (player: PlayerCard) => {
    setChallenged(player)
    setChallengeKey((key) => key + 1)
    setChallengeOpen(true)
  }
  const { screen, counts, challengeRooms, sharedRooms } = challenges
  const challengesReady = !screen.isPending && !(screen.isError && !screen.isFetchNextPageError)
  const badges: Partial<Record<SocialSection, number>> = { challenges: counts?.received, rooms: challengeRooms.length }

  const content: Record<SocialSection, ReactNode> = {
    challenges: <ChallengesTab list={challenges} onPlayers={() => setSection('players')} />,
    rooms: <RoomsTab list={challenges} creating={createRoom.isPending} onCreate={() => setRoomOpen(true)} />,
    players: (
      <>
        <div className="flex gap-2 px-4 pt-1 pb-3">
          {LIST_KEYS.map((value) => (
            <Chip key={value} selected={kind === value} onClick={() => setKind(value)}>
              {t(LISTS[value].label)}
            </Chip>
          ))}
        </div>
        <Players
          kind={kind}
          list={players}
          search={search}
          sort={t(SOCIAL_SORTS.find(({ value }) => value === sort)?.label ?? 'social.sortPresence')}
          onSort={() => setSortOpen(true)}
          onChallenge={openChallenge}
        />
      </>
    ),
  }
  const shown = (value: SocialSection) => {
    if (value === 'players' || challengesReady) return content[value]
    return screen.isPending ? <Loading section={value} /> : <Failed title={t(value === 'rooms' ? 'challenges.roomsErrorTitle' : 'challenges.errorTitle')} query={screen} />
  }

  return (
    <Screen
      title={t('nav.social')}
      actions={<NotificationBell />}
      search={section === 'players' ? { value: query, onChange: setQuery, placeholder: t('social.search'), label: t('social.search') } : undefined}
      bottomNav={<TabNav active="social" />}
      floating={
        // L'état vide porte déjà l'action.
        section === 'rooms' && challengesReady && challengeRooms.length + sharedRooms.length > 0 ? (
          <FloatingButton icon={PlusIcon} loading={createRoom.isPending} onClick={() => setRoomOpen(true)}>
            {t('challenges.createRoom')}
          </FloatingButton>
        ) : undefined
      }
      overlay={
        <>
          <SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sorts={SOCIAL_SORTS} value={sort} onChange={setSort} />
          <TopicPickerSheet
            open={roomOpen}
            onClose={() => setRoomOpen(false)}
            title={t('challenges.createRoom')}
            busy={createRoom.isPending}
            onPick={(topic) => {
              const closePicker = () => setRoomOpen(false)
              createRoom.start(topic.topicId, { onSuccess: closePicker, onLeave: closePicker })
            }}
          />
          <TopicPickerSheet
            key={challengeKey}
            title={t('player.challengeTitle', { name: challenged?.pseudonym ?? '' })}
            subtitle={t('player.pickTopic')}
            open={challengeOpen}
            busy={challenge.isPending}
            onClose={() => setChallengeOpen(false)}
            onPick={(topic) => {
              const closePicker = () => setChallengeOpen(false)
              if (challenged) challenge.start({ topic, opponent: challenged }, { onSuccess: closePicker, onLeave: closePicker })
            }}
          />
        </>
      }
      sticky={
        <div className="px-4 pt-1 pb-2">
          <Segmented tabs label={t('nav.social')} value={section} onChange={setSection} options={SOCIAL_SECTIONS.map((value) => ({ value, label: t(SECTION_LABELS[value]), badge: badges[value] }))} />
        </div>
      }
    >
      <TabPanel value={section} pages={SOCIAL_SECTIONS.map((value) => ({ value, content: shown(value) }))} />
    </Screen>
  )
}
