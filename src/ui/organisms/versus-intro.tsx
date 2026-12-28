import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { TitleRibbon } from '../atoms/title-ribbon'
import { cn } from '../lib/cn'
import { tierColor } from '../lib/tokens'
import { tokens, type TierCode } from '../tokens.generated'
import { Avatar } from '../atoms/avatar'
import { Badge } from '../atoms/badge'
import { Pill } from '../atoms/pill'
import { PlayerName } from '../molecules/player-name'
import { IntroStage, shutterStyle } from './intro-stage'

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
  /** Joue la séquence complète jusqu'à l'ouverture des volets. Sans animation : l'état tenu. */
  animated?: boolean
  /** Durée de la séquence (ms). */
  duration?: number
  /**
   * Temps déjà écoulé dans la séquence au montage (ms) : arrivée tardive ou remontage, elle reprend à cet instant au lieu
   * de rejouer depuis le début. Figé au montage.
   */
  elapsedMs?: number
  /** La partie peut être dévoilée : tant que c'est faux, la scène attend au milieu de la tenue. */
  ready?: boolean
  /** Tient en place tant que c'est vrai ; à faux, elle reprend et rouvre ses volets sur ce qui est dessous. */
  stays?: boolean
  /** La scène est en place (joueurs et « VS » arrivés) : le joueur peut être annoncé prêt. */
  onHeld?: () => void
  /** Avancée de la préparation, de 0 à 1 : l'anneau autour du « VS » paraît une fois la scène en place et s'y remplit. */
  progress?: number
  /** Durée de fermeture et d'ouverture des volets (ms), jeton `shutter` par défaut ; au-delà de 700, le disque paraît avant la jonction. */
  shutterDuration?: number
  /** Fin de la séquence, y compris en mouvement réduit : l'écran démonte alors le composant. */
  /** Les volets commencent à se rouvrir. */
  onOpening?: () => void
  /** Volets fermés : le moment de retirer la page dessous. */
  onCovered?: () => void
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

function Player({ player, side, animated }: { player: VersusPlayer; side: 'top' | 'bottom'; animated: boolean }) {
  const top = side === 'top'
  return (
    <div
      className={cn(
        // Pile verticale centrée dans la place libre : de la zone sûre au disque « VS » en haut, du disque à la zone sûre
        // en bas.
        'absolute inset-x-6 flex flex-col items-center justify-center gap-2 text-center',
        animated && (top ? 'jo-versus-player-me' : 'jo-versus-player-opponent'),
        top ? 'top-[calc(var(--jo-safe-top,0px)+8px)] bottom-[54px]' : 'top-[54px] bottom-[calc(var(--jo-safe-bottom,0px)+8px)]',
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
  )
}

/** Remplissage de l'anneau : assez lent pour se voir quand la préparation est instantanée, fini avant le repli du disque. */
const FILL_MS = 1000
/** Scène qui reste : le volet suivant part à l'instant serveur, l'anneau doit être plein à ce moment-là. */
const STAYS_FILL_MS = 400

/** Halo du palier ; sans palier (profil en chargement) : halo gris neutre, jamais l'accent doré. */
const glowOf = (player: VersusPlayer) => (player.tier ? tierColor(player.tier) : 'var(--jo-muted)')

/**
 * Face-à-face plein écran avant la première manche, et transition vers elle : les volets se ferment sur la page en cours
 * (le salon), qui reste visible jusque-là, puis se rouvrent sur la partie.
 */
export function VersusIntro({ me, opponent, animated = false, duration = 4000, elapsedMs = 0, ready = true, stays = false, onHeld, progress, shutterDuration, onOpening, onCovered, onComplete, className }: VersusIntroProps) {
  // Figé au montage : un nouveau délai relancerait l'animation en cours.
  // Arrivé après la tenue d'une scène qui reste : elle reprend en place, sans se replier.
  const [startAt] = useState(() => -Math.min(Math.max(0, elapsedMs), stays ? duration / 2 : duration))
  const [held, setHeld] = useState(false)
  const waiting = animated && held && !ready
  // Les volets ne s'ouvrent qu'une fois l'anneau allé au bout.
  const [filled, setFilled] = useState(false)
  // Une scène qui a tenu n'attend plus son anneau pour repartir : il finit pendant le repli, sans retarder l'ouverture.
  const [stayed] = useState(stays)
  const paused = animated && held && (stays || !ready || (!stayed && progress !== undefined && !filled))
  return (
    <div
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onComplete?.()
      }}
      style={{ '--jo-versus-duration': `${duration}ms`, '--jo-versus-delay': `${startAt}ms`, ...shutterStyle(shutterDuration), '--jo-intro-fill': `${stays ? STAYS_FILL_MS : FILL_MS}ms` } as CSSProperties}
      className={cn('relative h-full overflow-hidden text-jo-text', animated ? 'jo-versus-clock' : 'bg-jo-bg', paused && 'jo-held', className)}
    >
      {animated && <span className="jo-versus-backdrop absolute inset-0" />}
      {animated && (
        <span
          className="jo-versus-cover"
          onAnimationEnd={onCovered}
        />
      )}
      {animated && <span className="jo-intro-hold" onAnimationEnd={() => {
            setHeld(true)
            onHeld?.()
          }} />}
      {animated && <span className="jo-versus-opening" onAnimationEnd={onOpening} />}
      <IntroStage
        animated={animated}
        // La jauge ne part qu'une fois les joueurs et le « VS » arrivés.
        progress={held ? progress : undefined}
        onFilled={setFilled}
        waiting={waiting}
        topGlow={glowOf(me)}
        bottomGlow={glowOf(opponent)}
        top={<Player player={me} side="top" animated={animated} />}
        bottom={<Player player={opponent} side="bottom" animated={animated} />}
        mark="VS"
      />
    </div>
  )
}