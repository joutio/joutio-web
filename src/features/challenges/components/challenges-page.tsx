import { type ChallengesTab } from '@joutio/client/account'
import { contentOfPages } from '@joutio/client/core'
import type { PlayerCard } from '@joutio/client/player'
import {
  CHALLENGE_SORTS,
  DEFAULT_CHALLENGE_SORT,
  useAcceptChallenge,
  useCancelChallenge,
  useChallengesScreen,
  useDeclineChallenge,
  useRemindChallenge,
  type ChallengeItem,
  type ChallengeSort,
  type RoomItem,
} from '@joutio/client/game'
import { DoorOpenIcon, LightningIcon, PlusIcon, SwordIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { NotificationBell } from '@/features/notifications'
import { ContactPickerSheet, useChallengePlayer, useCreatePrivateRoom } from '@/features/play'
import { TabNav } from '@/features/shell'
import { TopicPickerSheet } from '@/features/topics'
import { useT, type MessageKey } from '@/lib/i18n'
import { readServerNow } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { showDialog } from '@/shared/dialog'
import { useDuration } from '@/shared/duration'
import { feedFooterProps } from '@/shared/paging'
import { CHALLENGES_TABS, ROUTES } from '@/shared/routes'
import { SortSheet } from '@/shared/sort-sheet'
import { toast } from '@/shared/toast'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, ChallengeListRow, EmptyState, FeedFooter, FloatingButton, Segmented, TabPanel, ListRow, ListSummary, Screen, SectionHeader, Skeleton } from '@/ui'
import { useAcceptedChallengeStore } from '../accepted-challenge-store'
import { errorText, toastError } from '@/shared/error'

const PAGE = 'grid content-start gap-6 px-4 pt-1 pb-8'

const TAB_LABELS: Record<ChallengesTab, MessageKey> = {
  received: 'challenges.received',
  sent: 'challenges.sent',
  rooms: 'challenges.rooms',
}

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

function Loading() {
  const t = useT()
  return (
    <div className="grid gap-2 px-4 pt-1 pb-6" aria-label={t('common.loading')}>
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} shape="card" className="h-28" />
      ))}
    </div>
  )
}

/** Délai avant la prochaine relance d'un défi envoyé (`remindableAt` du serveur), 0 si elle est possible. */
const remindDelay = (challenge: ChallengeItem, now: number) => (challenge.remindableAt ? Math.max(0, Date.parse(challenge.remindableAt) - now) : 0)

/** Re-rend l'écran toutes les 15 s tant que `active` : le décompte de la relance avance sans relire le serveur. */
function useTicking(active: boolean) {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setTick((tick) => tick + 1), 15_000)
    return () => window.clearInterval(timer)
  }, [active])
}

type ChallengeActions = {
  accept: ReturnType<typeof useAcceptChallenge>
  decline: ReturnType<typeof useDeclineChallenge>
  cancel: ReturnType<typeof useCancelChallenge>
  remind: ReturnType<typeof useRemindChallenge>
}

/** Une action en cours sur ce défi. */
const pendingFor = (mutation: { isPending: boolean; variables?: { path: { challengeId: string } } }, challengeId: string) =>
  mutation.isPending && mutation.variables?.path.challengeId === challengeId

/** Un défi : le joueur, le sujet et le délai, puis deux actions (Refuser / Accepter, Annuler / Relancer). */
function ChallengeRow({
  challenge,
  kind,
  last,
  now,
  actions: { accept, decline, cancel, remind },
  decliningAll = false,
}: {
  challenge: ChallengeItem
  kind: 'received' | 'sent'
  last: boolean
  now: number
  actions: ChallengeActions
  /** « Tout refuser » en cours : la ligne attend sans tourner. */
  decliningAll?: boolean
}) {
  const t = useT()
  const duration = useDuration()
  const identity = usePlayerIdentity()
  const follow = useAcceptedChallengeStore((state) => state.follow)
  const { challengeId, opponent, topic } = challenge
  const src = usePlayerAvatar(opponent)
  const path = { challengeId }
  const status =
    kind === 'received'
      ? t('challenges.expiresIn', { duration: duration(Date.parse(challenge.expiresAt) - now) })
      : t('challenges.waiting', { duration: duration(now - Date.parse(challenge.issuedAt)) })
  const common = { name: opponent.pseudonym, premium: opponent.premium, src, sub: t('common.dotPair', { a: topic.name, b: status }), onClick: identity.open(opponent.playerId), last }
  if (kind === 'received')
    return (
      <ChallengeListRow
        {...common}
        primary={{
          label: t('challenges.accept'),
          loading: pendingFor(accept, challengeId),
          disabled: accept.isPending || decliningAll,
          // Accepter : le salon naît ensuite chez matchmaking ; il s'ouvre dès qu'il existe (`AcceptedChallengeRuntime`).
          onClick: () => accept.mutate({ path }, { onSuccess: () => follow(challengeId), onError: (error) => toastError(error, t('challenges.acceptError')) }),
        }}
        secondary={{
          label: t('challenges.decline'),
          loading: !decliningAll && pendingFor(decline, challengeId),
          disabled: decline.isPending || decliningAll,
          onClick: () => decline.mutate({ path }, { onError: (error) => toastError(error, t('challenges.declineError')) }),
        }}
      />
    )
  const remindIn = remindDelay(challenge, now)
  return (
    <ChallengeListRow
      {...common}
      primaryVariant="tinted"
      // Relance au plus toutes les 10 min (`defis.md` § 5) : le décompte s'affiche dans le bouton.
      primary={{
        label: remindIn > 0 ? t('challenges.remindIn', { duration: duration(remindIn) }) : t('challenges.remind'),
        loading: pendingFor(remind, challengeId),
        disabled: remindIn > 0 || remind.isPending,
        onClick: () =>
          remind.mutate(
            { path },
            { onSuccess: () => toast.success(t('challenges.reminded')), onError: (error) => toastError(error, t('challenges.remindError')) },
          ),
      }}
      secondary={{
        label: t('challenges.cancel'),
        loading: pendingFor(cancel, challengeId),
        disabled: cancel.isPending,
        onClick: () => cancel.mutate({ path }, { onError: (error) => toastError(error, t('challenges.cancelError')) }),
      }}
    />
  )
}

/** Un salon qui attend les joueurs : ouvre le salon. */
function RoomRow({ room, last, now }: { room: RoomItem; last: boolean; now: number }) {
  const t = useT()
  const navigate = useNavigate()
  const duration = useDuration()
  const opponent = room.opponent ? t('challenges.roomWith', { name: room.opponent.pseudonym }) : t('challenges.roomWaiting')
  const who = room.origin === 'REMATCH' ? t('common.dotPair', { a: t('result.rematch'), b: opponent }) : opponent
  return (
    <ListRow
      icon={room.origin === 'SHARED' ? DoorOpenIcon : SwordIcon}
      label={room.topic.name}
      sub={t('challenges.roomSub', { who, duration: duration(Date.parse(room.expiresAt) - now) })}
      control="chevron"
      onClick={() => void navigate(ROUTES.room(room.roomId))}
      last={last}
    />
  )
}

/**
 * Défis (`design/specs/screens/defis.md`, lab `/screens/defis?view=compact`) : barre « Défis » (cloche, Réglages), puis
 * onglets Reçus / Envoyés / Salons comme l'Accueil (2026-11-14), leur nombre dans le libellé. Reçus (par défaut) :
 * liste paginée et « Tout refuser » confirmé. L'onglet est dans l'URL (`?tab=sent`) : les notifications y mènent.
 * L'écran vient du serveur (`useChallengesScreen`), relu sur ses signaux.
 */
export function ChallengesPage() {
  const t = useT()
  const navigate = useNavigate()
  const [sort, setSort] = useState<ChallengeSort>(DEFAULT_CHALLENGE_SORT)
  const [sortOpen, setSortOpen] = useState(false)
  const screen = useChallengesScreen({ sort })
  const actions: ChallengeActions = { accept: useAcceptChallenge(), decline: useDeclineChallenge(), cancel: useCancelChallenge(), remind: useRemindChallenge() }
  const createRoom = useCreatePrivateRoom()
  const [tab, setTab] = useTabParam(CHALLENGES_TABS, 'received')
  const [pickerOpen, setPickerOpen] = useState(false)
  // Envoyés : un contact, puis le sujet du défi.
  const challenge = useChallengePlayer()
  const [contactsOpen, setContactsOpen] = useState(false)
  const [opponent, setOpponent] = useState<PlayerCard>()
  const [topicOpen, setTopicOpen] = useState(false)

  const first = screen.data?.pages[0]
  const received = contentOfPages(screen.data?.pages, (page) => page.received)
  const sent = first?.sent ?? []
  const counts: Record<ChallengesTab, number> = first?.counts ?? { received: 0, sent: 0, rooms: 0 }
  const now = readServerNow()
  useTicking(sent.some((challenge) => remindDelay(challenge, now) > 0))
  const loading = screen.isPending
  const failed = screen.isError
  const empty = !loading && !failed && counts.received + counts.sent + counts.rooms === 0
  // Le nom seul ; la pastille compte ce qui attend le joueur : les défis reçus, et les salons d'un défi accepté.
  const badges: Partial<Record<ChallengesTab, number>> = { received: counts.received, rooms: first?.challengeRooms.length }
  const tabs = CHALLENGES_TABS.map((value) => ({ value, label: t(TAB_LABELS[value]), badge: badges[value] }))

  // Tout refuser : un refus par défi reçu chargé, envoyés ensemble ; l'écran se relit sur `CHALLENGES`.
  const [decliningAll, setDecliningAll] = useState(false)
  const declineAll = () => {
    setDecliningAll(true)
    void Promise.all(received.map(({ challengeId }) => actions.decline.mutateAsync({ path: { challengeId } })))
      .catch((error) => toastError(error, t('challenges.declineError')))
      .finally(() => setDecliningAll(false))
  }
  const refuseAll = () =>
    showDialog({
      title: t('challenges.refuseAllTitle', { count: counts.received }),
      message: t('challenges.refuseAllText'),
      icon: LightningIcon,
      tone: 'danger',
      actions: [
        { label: t('challenges.refuseAll'), variant: 'filled', tone: 'destructive', onClick: declineAll },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  const row = (challenge: ChallengeItem, kind: 'received' | 'sent', index: number, total: number) => (
    <ChallengeRow key={challenge.challengeId} challenge={challenge} kind={kind} last={index === total - 1} now={now} actions={actions} decliningAll={decliningAll} />
  )
  // Onglet Salons (`defis.md` § 1) : défis acceptés (défi, revanche, appariement), puis salons privés.
  const roomSections = [
    ['challenges.acceptedChallenges', first?.challengeRooms ?? []],
    ['challenges.privateRooms', first?.sharedRooms ?? []],
  ] as const

  const listed = !loading && !failed && !empty
  const floating =
    listed && tab === 'sent' ? (
      <FloatingButton icon={SwordIcon} onClick={() => setContactsOpen(true)}>
        {t('challenges.challengeFollowed')}
      </FloatingButton>
    ) : listed && tab === 'rooms' ? (
      <FloatingButton icon={PlusIcon} loading={createRoom.isPending} onClick={() => setPickerOpen(true)}>
        {t('challenges.createRoom')}
      </FloatingButton>
    ) : undefined

  return (
    <Screen
      title={t('nav.challenges')}
      actions={<NotificationBell />}
      bottomNav={<TabNav active="challenges" />}
      floating={floating}
      overlay={
        <>
          <SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sorts={CHALLENGE_SORTS} value={sort} onChange={setSort} />
          <TopicPickerSheet
            open={pickerOpen}
            onClose={() => setPickerOpen(false)}
            title={t('challenges.createRoom')}
            busy={createRoom.isPending}
            onPick={(topic) => {
              const closePicker = () => setPickerOpen(false)
              createRoom.start(topic.topicId, { onSuccess: closePicker, onLeave: closePicker })
            }}
          />
          <ContactPickerSheet
            open={contactsOpen}
            onClose={() => setContactsOpen(false)}
            onPick={(player) => {
              setOpponent(player)
              setTopicOpen(true)
            }}
          />
          <TopicPickerSheet
            open={topicOpen}
            onClose={() => setTopicOpen(false)}
            title={t('player.challengeTitle', { name: opponent?.pseudonym ?? '' })}
            subtitle={t('player.pickTopic')}
            busy={challenge.isPending}
            onPick={(topic) => {
              const closeSheets = () => {
                setTopicOpen(false)
                setContactsOpen(false)
              }
              if (opponent) challenge.start({ topic, opponent }, { onSuccess: closeSheets, onLeave: closeSheets })
            }}
          />
        </>
      }
      sticky={
        !empty && !failed && !loading && (
          <div className="px-4 pt-1 pb-3">
            <Segmented tabs label={t('nav.challenges')} options={tabs} value={tab} onChange={setTab} />
          </div>
        )
      }
    >
      {loading && <Loading />}
      {failed && (
        <EmptyState
          className="pt-16"
          icon={WarningCircleIcon}
          title={t('challenges.errorTitle')}
          description={errorText(screen.error)}
          action={
            <Button loading={screen.isFetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )}
      {empty && (
        <EmptyState
          className="pt-16"
          icon={LightningIcon}
          title={t('challenges.emptyTitle')}
          description={t('challenges.emptyText')}
          action={
            <div className="grid gap-2">
              <Button full loading={createRoom.isPending} onClick={() => setPickerOpen(true)}>
                {t('challenges.createRoom')}
              </Button>
              <Button full variant="tinted" onClick={() => void navigate(ROUTES.social)}>
                {t('challenges.challengeFollowed')}
              </Button>
            </div>
          }
        />
      )}
      {!loading && !failed && !empty && (
        <TabPanel
          value={tab}
          pages={[
            {
              value: 'received',
              content: (
                <div className={PAGE}>
                  {received.length === 0 ? (
                    <EmptyState icon={LightningIcon} title={t('challenges.noReceived')} description={t('challenges.noReceivedText')} />
                  ) : (
                    <section className="grid gap-3">
                      <SectionHeader
                        title={t('challenges.received')}
                        action={
                          <Button variant="plain" tone="destructive" size="S" loading={decliningAll} onClick={refuseAll}>
                            {t('challenges.refuseAll')}
                          </Button>
                        }
                      />
                      <ListSummary
                        count={t(counts.received > 1 ? 'challenges.receivedMany' : 'challenges.receivedOne', { count: counts.received })}
                        sort={t(CHALLENGE_SORTS.find(({ value }) => value === sort)?.label ?? 'challenges.sortExpiry')}
                        onSort={() => setSortOpen(true)}
                      />
                      <div className={CARD}>{received.map((challenge, index) => row(challenge, 'received', index, received.length))}</div>
                      <FeedFooter {...feedFooterProps(screen)} endLabel={t('challenges.receivedEnd')} />
                    </section>
                  )}
                </div>
              ),
            },
            {
              value: 'sent',
              content: (
                <div className={PAGE}>
                  {sent.length === 0 ? (
                    <EmptyState icon={LightningIcon} title={t('challenges.noSent')} description={t('challenges.noSentText')} />
                  ) : (
                    <section className="grid gap-3">
                      <SectionHeader title={t('challenges.sent')} />
                      <div className={CARD}>{sent.map((challenge, index) => row(challenge, 'sent', index, sent.length))}</div>
                    </section>
                  )}
                </div>
              ),
            },
            {
              value: 'rooms',
              content: (
                <div className={PAGE}>
                  {counts.rooms === 0 ? (
                    <EmptyState icon={DoorOpenIcon} title={t('challenges.noRoom')} description={t('challenges.noRoomText')} />
                  ) : (
                    roomSections.map(
                      ([title, list]) =>
                        list.length > 0 && (
                          <section key={title} className="grid gap-3">
                            <SectionHeader title={t(title)} />
                            <div className={CARD}>
                              {list.map((room, index) => (
                                <RoomRow key={room.roomId} room={room} last={index === list.length - 1} now={now} />
                              ))}
                            </div>
                          </section>
                        ),
                    )
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
    </Screen>
  )
}
