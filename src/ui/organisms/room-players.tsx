import { useState, type ReactNode } from 'react'
import { ClockIcon, LightningIcon, UserPlusIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import type { TierCode } from '../tokens.generated'
import { Avatar } from '../atoms/avatar'
import { PlayerName } from '../molecules/player-name'
import { useT } from '@/lib/i18n'

export type RoomPlayer = {
  name: string
  tier?: TierCode
  src?: string
  /** État sous le nom ; « Dans le salon » (présent) ou « Pas encore là » (absent) par défaut. */
  status?: string
  /** Pas encore arrivé : avatar estompé, horloge, état en gris (2026-11-07). */
  away?: boolean
  premium?: boolean
  /** `SpeechBubble` posée au-dessus de l'avatar, sans rien décaler. */
  bubble?: ReactNode
}

export type RoomPlayersProps = {
  me: RoomPlayer
  /** Absent : place libre (salon partagé sans second joueur). */
  opponent?: RoomPlayer
  /** Les deux joueurs sont là et l'arrivée du dernier est finie. Rien s'ils l'étaient déjà au montage. */
  onReady?: () => void
  className?: string
}

type SeatProps = {
  player: RoomPlayer
  side: 'me' | 'opponent'
  enters?: boolean
  /** Il libère sa place : appelé une fois sorti. */
  onLeft?: () => void
}

function Seat({ player, side, enters = false, onLeft }: SeatProps) {
  const t = useT()
  const away = player.away ?? false
  // Parti après être venu : on le dit, au lieu de « Pas encore là ».
  const [came, setCame] = useState(!away)
  if (!away && !came) setCame(true)
  return (
    <div
      onAnimationEnd={onLeft && ((event) => event.animationName === 'jo-seat-leave' && onLeft())}
      className="col-start-1 row-start-1 grid min-w-0 justify-items-center gap-2 text-center"
    >
      <div className={cn('relative', enters && 'jo-seat-in', onLeft && 'jo-seat-leave')}>
        <span className={cn('jo-seat-presence relative block', away && 'opacity-45')}>
          <span data-flight={side} className="flex">
            <Avatar name={player.name} src={player.src} tier={player.tier} size="xxl" />
          </span>
          <span
            className={cn(
              'jo-seat-presence absolute right-0 bottom-0 grid size-7 place-items-center rounded-jo-full border-3 border-jo-bg',
              away ? 'bg-jo-raised text-jo-muted' : 'bg-jo-correct text-jo-bg',
            )}
            aria-hidden
          >
            {away ? <ClockIcon size={14} weight="bold" /> : <LightningIcon size={14} weight="fill" />}
          </span>
        </span>
        {player.bubble && <div className={cn('absolute bottom-[calc(100%+6px)] z-10', side === 'me' ? 'left-0' : 'right-0')}>{player.bubble}</div>}
      </div>
      <div className={cn('grid min-w-0 max-w-full justify-items-center gap-2', enters && 'jo-seat-name', onLeft && 'jo-seat-out')}>
        <PlayerName name={player.name} premium={player.premium} className="jo-type-headline justify-center" />
        <span className={cn('jo-seat-presence jo-type-caption font-semibold', away ? 'text-jo-muted' : 'text-jo-correct')}>{player.status ?? (away ? t(came ? 'room.leftRoom' : 'ds.notHereYet') : t('room.inRoom'))}</span>
      </div>
    </div>
  )
}

/** Place libre ; `leaves` : elle s'efface sous le joueur qui la prend ; `returns` : elle reparaît quand il la libère. */
function EmptySeat({ leaves, returns }: { leaves: boolean; returns: boolean }) {
  const t = useT()
  return (
    <div aria-hidden={leaves || undefined} className={cn('col-start-1 row-start-1 grid min-w-0 justify-items-center gap-2 text-center', leaves && 'jo-seat-out', returns && 'jo-seat-back')}>
      <span className="grid size-[88px] place-items-center rounded-jo-full border-2 border-dashed border-jo-border text-jo-muted">
        <UserPlusIcon size={30} aria-hidden />
      </span>
      <strong className="jo-type-headline text-jo-muted">{t('ds.waiting')}</strong>
      <span className="jo-type-caption text-jo-muted">{t('ds.startsWithTwo')}</span>
    </div>
  )
}

/**
 * Face-à-face du salon : présence de chacun, place encore libre, éclair vert quand les deux sont là. Un joueur qui arrive
 * prend la place libre en glissant depuis son côté, ou perd son estompe s'il était connu ; l'éclair central s'allume en dernier.
 * Un départ joue l'inverse : il s'estompe s'il garde sa place, ou ressort par son côté s'il la libère ; l'éclair s'éteint aussitôt.
 */
export function RoomPlayers({ me, opponent, onReady, className }: RoomPlayersProps) {
  const t = useT()
  const ready = Boolean(opponent) && !me.away && !opponent?.away
  // Déjà là au montage : rien ne se joue.
  const [settled, setSettled] = useState(ready)
  if (!ready && settled) setSettled(false)
  const [seated, setSeated] = useState(Boolean(opponent))
  const [last, setLast] = useState(opponent)
  if (opponent && opponent !== last) setLast(opponent)
  const leaving = !opponent && seated ? last : undefined
  const enters = Boolean(opponent) && !seated
  return (
    <div
      aria-label={ready ? t('room.bothHere') : undefined}
      className={cn('grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3', className)}
    >
      <Seat player={me} side="me" />
      <span className="relative mt-[30px] grid size-7 place-items-center rounded-jo-full bg-jo-raised text-jo-muted" aria-hidden>
        <LightningIcon size={14} weight="fill" />
        <span
          className={cn(
            'jo-room-green absolute inset-0 grid place-items-center rounded-jo-full bg-jo-correct text-jo-bg',
            !ready && 'scale-50 opacity-0',
            ready && !settled && 'jo-room-spark',
            ready && !settled && enters && 'jo-room-spark-late',
          )}
          onAnimationEnd={() => {
            setSettled(true)
            setSeated(true)
            onReady?.()
          }}
        >
          <LightningIcon size={14} weight="fill" />
        </span>
      </span>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)]">
        {(!opponent || enters) && <EmptySeat leaves={enters} returns={leaving !== undefined} />}
        {leaving && <Seat player={{ ...leaving, bubble: undefined }} side="opponent" onLeft={() => setSeated(false)} />}
        {opponent && <Seat player={opponent} side="opponent" enters={enters} />}
      </div>
    </div>
  )
}
