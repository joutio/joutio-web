import { contentOfPages } from '@joutio/client/core'
import { useSocialScreen, type PlayerCard, type PlayerRowItem } from '@joutio/client/player'
import { SwordIcon, UsersThreeIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { NotificationBell } from '@/features/notifications'
import { SettingsButton } from '@/features/settings'
import { useChallengePlayer } from '@/features/play'
import { presenceDot } from '@/features/player'
import { TabNav } from '@/features/shell'
import { TopicPickerSheet } from '@/features/topics'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, EmptyState, FeedFooter, Segmented, MorphingHeader, PlayerRow, Screen, Skeleton, StickyBar, TabsScrollView } from '@/ui'
import { errorText } from '@/shared/error'

type Tab = 'following' | 'followers'
type SocialList = ReturnType<typeof useSocialScreen>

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

function Players({ tab, list, onChallenge }: { tab: Tab; list: SocialList; onChallenge: (player: PlayerCard) => void }) {
  const t = useT()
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
  if (players.length === 0) {
    return (
      <EmptyState
        icon={UsersThreeIcon}
        title={t(tab === 'following' ? 'social.followingEmptyTitle' : 'social.followersEmptyTitle')}
        description={t(tab === 'following' ? 'social.followingEmptyText' : 'social.followersEmptyText')}
      />
    )
  }
  return (
    <div className="px-4 pt-1 pb-8">
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        {players.map((item, index) => (
          <ContactRow key={item.player.playerId} item={item} onChallenge={onChallenge} last={index === players.length - 1} />
        ))}
      </div>
      <FeedFooter className="pt-4" {...feedFooterProps(list)} endLabel={t('social.end')} />
    </div>
  )
}

/**
 * Social (`design/specs/screens/social.md`, lab `/screens/social?view=compact`) : abonnements et abonnés, les plus
 * récemment suivis d'abord, et défi par l'épée de chaque ligne. La ligne ouvre la fiche ; on suit depuis la fiche. Le
 * serveur pagine par 20 ; les compteurs des onglets viennent de l'écran.
 */
export function SocialPage() {
  const t = useT()
  const [tab, setTab] = useTabParam<Tab>(['following', 'followers'], 'following')
  const following = useSocialScreen('FOLLOWING')
  const followers = useSocialScreen('FOLLOWERS')
  const counts = following.data?.pages[0] ?? followers.data?.pages[0]
  const [challenged, setChallenged] = useState<PlayerCard | null>(null)
  const [challengeOpen, setChallengeOpen] = useState(false)
  const [challengeKey, setChallengeKey] = useState(0)
  const challenge = useChallengePlayer()

  const openChallenge = (player: PlayerCard) => {
    setChallenged(player)
    setChallengeKey((key) => key + 1)
    setChallengeOpen(true)
  }
  const pages = (['following', 'followers'] as const).map((value) => ({
    value,
    content: <Players tab={value} list={value === 'following' ? following : followers} onChallenge={openChallenge} />,
  }))

  return (
    <Screen
      header={
        <MorphingHeader
          title={t('nav.social')}
          rightAction={
            <>
              <NotificationBell />
              <SettingsButton from="social" />
            </>
          }
        />
      }
      bottomNav={<TabNav active="social" />}
      overlay={
        <>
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
    >
      <StickyBar>
        <div className="grid gap-3 px-4 pt-1 pb-2">
          <Segmented tabs
            label={t('social.tabs')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'following', label: t('social.following', { count: counts?.following ?? 0 }) },
              { value: 'followers', label: t('social.followers', { count: counts?.followers ?? 0 }) },
            ]}
          />
        </div>
      </StickyBar>
      <TabsScrollView fill value={tab} onChange={setTab} pages={pages} />
    </Screen>
  )
}
