import type { RoomItem } from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import { DoorOpenIcon, SwordIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { useDuration } from '@/shared/duration'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, ListRow, SectionHeader } from '@/ui'
import type { ChallengeList } from '../hooks/use-challenge-list'

/** Un salon qui attend les joueurs : ouvre le salon. */
function RoomRow({ room, last, now }: { room: RoomItem; last: boolean; now: number }) {
  const t = useT()
  const navigate = useNavigate()
  const duration = useDuration()
  const opponent = room.opponent ? t('challenges.roomWith', { name: playerName(room.opponent, t) }) : t('challenges.roomWaiting')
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

/** Onglet Salons de Social (`social.md` § Salons) : défis acceptés (défi ou revanche), puis salons privés. */
export function RoomsTab({ list: { challengeRooms, sharedRooms, now }, creating, onCreate }: { list: ChallengeList; creating: boolean; onCreate: () => void }) {
  const t = useT()
  if (challengeRooms.length + sharedRooms.length === 0)
    return (
      <EmptyState
        icon={DoorOpenIcon}
        title={t('challenges.noRoom')}
        description={t('challenges.noRoomText')}
        action={
          <Button full loading={creating} onClick={onCreate}>
            {t('challenges.createRoom')}
          </Button>
        }
      />
    )
  const sections = [
    ['challenges.acceptedChallenges', challengeRooms],
    ['challenges.privateRooms', sharedRooms],
  ] as const
  return (
    <div className="grid content-start gap-6 px-4 pt-1 pb-8">
      {sections.map(
        ([title, rooms]) =>
          rooms.length > 0 && (
            <section key={title} className="grid gap-3">
              <SectionHeader title={t(title)} />
              <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
                {rooms.map((room, index) => (
                  <RoomRow key={room.roomId} room={room} last={index === rooms.length - 1} now={now} />
                ))}
              </div>
            </section>
          ),
      )}
    </div>
  )
}
