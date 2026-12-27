import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { TitleRibbon } from '../atoms/title-ribbon'
import { cn } from '../lib/cn'
import { tierColor } from '../lib/tokens'
import { tokens, type CategoryCode, type TierCode } from '../tokens.generated'
import { Avatar } from '../atoms/avatar'
import { Badge } from '../atoms/badge'
import { Pill } from '../atoms/pill'
import { PlayerName } from '../molecules/player-name'
import { TopicChip } from '../molecules/topic-chip'

export type VersusPlayer = {
  name: string
  tier?: TierCode
  src?: string
  /** Titre porté, en ruban à la couleur de **son** palier (pas celui du classement). Sans titre porté : rien. */
  title?: { tier: TierCode; text: string }
  /** Elo : avec `tier`, pastille de palier « Or · 867 » comme sur Profil ; sans palier (profil en chargement), rien. */
  rating?: number
  /** Pays déjà formaté (« 🇫🇷 France »), en pastille neutre comme sur Profil. */
  country?: string
  /** Texte libre en pastille neutre (« Entraînement » contre le bot). */
  detail?: string
  premium?: boolean
}

export type VersusIntroProps = {
  me: VersusPlayer
  opponent: VersusPlayer
  topic: string
  category: CategoryCode
  rounds: number
  /** Joue la séquence complète jusqu'à l'ouverture des volets. Sans animation : l'état tenu. */
  animated?: boolean
  /** Durée de la séquence (ms). */
  duration?: number
  /**
   * Temps déjà écoulé dans la séquence au montage (ms) : arrivée tardive ou remontage, elle reprend à cet instant au lieu
   * de rejouer depuis le début. Figé au montage.
   */
  elapsedMs?: number
  /** Fin de la séquence, y compris en mouvement réduit : l'écran démonte alors le composant. */
  onComplete?: () => void
  className?: string
}

/** Ruban du titre porté à la largeur de la colonne (260 px au plus) : un long titre est tronqué, jamais coupé par l'écran. */
function WornTitle({ title }: { title: NonNullable<VersusPlayer['title']> }) {
  const column = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(220)
  useLayoutEffect(() => {
    const element = column.current
    if (!element) return
    const observer = new ResizeObserver(() => setWidth(Math.min(element.clientWidth, 260)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={column} className="flex w-full min-w-0 flex-none justify-center">
      <TitleRibbon tier={title.tier} text={title.text} width={width} />
    </div>
  )
}

function Panel({ player, side, animated }: { player: VersusPlayer; side: 'top' | 'bottom'; animated: boolean }) {
  const top = side === 'top'
  // Halo du palier ; sans palier (profil en chargement) : halo gris neutre, jamais l'accent doré.
  const glow = player.tier ? tierColor(player.tier) : 'var(--jo-muted)'
  return (
    <div
      className={cn('absolute inset-x-0 overflow-hidden', top ? 'top-0 bottom-1/2 bg-jo-surface' : 'top-1/2 bottom-0 bg-jo-bg', animated && `jo-versus-${side}`)}
      style={{ backgroundImage: `radial-gradient(circle at ${top ? '10% 90%' : '90% 10%'}, color-mix(in oklab, ${glow} 20%, transparent), transparent 65%)` }}
    >
      <div
        className={cn(
          // Pile verticale centrée dans la place libre : de la zone sûre au disque « VS » en haut, de la pastille du sujet à
          // la zone sûre en bas.
          'absolute inset-x-6 flex flex-col items-center justify-center gap-2 text-center',
          animated && (top ? 'jo-versus-player-me' : 'jo-versus-player-opponent'),
          top ? 'top-[calc(var(--jo-safe-top,0px)+8px)] bottom-[54px]' : 'top-[94px] bottom-[calc(var(--jo-safe-bottom,0px)+8px)]',
        )}
      >
        <Avatar name={player.name} src={player.src} tier={player.tier} size="xxl" className="flex-none" />
        <PlayerName as="span" name={player.name} premium={player.premium} badgeSize={22} className="jo-type-title-2 justify-center font-bold" />
        {player.title && <WornTitle title={player.title} />}
        {(player.rating !== undefined || player.country || player.detail) && (
          <div className="flex flex-wrap justify-center gap-2">
            {player.rating !== undefined && player.tier && (
              <Badge variant="tier" tier={player.tier}>{`${tokens.tier[player.tier].label} · ${player.rating}`}</Badge>
            )}
            {player.country && <Pill>{player.country}</Pill>}
            {player.detail && <Pill>{player.detail}</Pill>}
          </div>
        )}
      </div>
    </div>
  )
}

/** Face-à-face plein écran avant la première manche. */
export function VersusIntro({ me, opponent, topic, category, rounds, animated = false, duration = 4000, elapsedMs = 0, onComplete, className }: VersusIntroProps) {
  // Figé au montage : un nouveau délai relancerait l'animation en cours.
  const [startAt] = useState(() => -Math.min(Math.max(0, elapsedMs), duration))
  return (
    <div
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onComplete?.()
      }}
      style={{ '--jo-versus-duration': `${duration}ms`, '--jo-versus-delay': `${startAt}ms` } as CSSProperties}
      className={cn('relative h-full overflow-hidden text-jo-text', animated ? 'jo-versus-clock' : 'bg-jo-bg', className)}
    >
      <Panel player={me} side="top" animated={animated} />
      <Panel player={opponent} side="bottom" animated={animated} />
      <div className={cn('absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-jo-accent', animated && 'jo-versus-seam')} />
      <div className="absolute top-1/2 left-1/2 size-[76px] -translate-x-1/2 -translate-y-1/2">
        {animated && <span className="jo-versus-ring absolute inset-0 rounded-jo-full ring-2 ring-jo-accent" />}
        <div className={cn('jo-type-title-2 grid size-full place-items-center rounded-jo-full bg-jo-accent font-bold text-jo-on-accent ring-8 ring-jo-accent/15', animated && 'jo-versus-disc')}>
          VS
        </div>
      </div>
      <div className="absolute inset-x-0 top-[calc(50%+54px)] flex justify-center">
        <TopicChip topic={topic} category={category} detail={`${rounds} manches`} className={cn(animated && 'jo-versus-chip')} />
      </div>
    </div>
  )
}
