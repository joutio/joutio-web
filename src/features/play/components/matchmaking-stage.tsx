import { countryName, countryPosition } from '@joutio/client/core/geo'
import type { DuelPlayerCard } from '@joutio/client/game'
import type { TopicItem } from '@joutio/client/topics'
import { CheckCircleIcon } from '@phosphor-icons/react'
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { tierOf } from '@/shared/tier'
import { Avatar, cn, CountdownButton, MatchmakingMap, PlayerName, RandomTopicChip, tokens, TopicChip, type MapPlayer } from '@/ui'

/** Carte de l'adversaire trouvé avant le face-à-face : le temps de la lire, et d'annuler la partie. */
const FOUND_MS = 3000

/** Panneau bas d'un état, sur toute la largeur. */
const PANEL = 'absolute inset-x-4 bottom-[calc(var(--jo-safe-bottom,0px)+16px)]'
/** Panneau des états à bouton Annuler (recherche, adversaire trouvé) : loin du bord, et au même endroit. */
const PANEL_RAISED = 'absolute inset-x-4 bottom-[calc(var(--jo-safe-bottom,0px)+40px)]'

/**
 * Mode et sujet de la partie, en haut : toutes les actions sont en bas, à portée de pouce. `null` : au hasard, pas encore tiré.
 * Sans `topic`, le panneau de l'état dit déjà le sujet, et monte jusque-là.
 */
function Chrome({ topic }: { topic?: TopicItem | null }) {
  const t = useT()
  return (
    <div className="absolute inset-x-4 top-[calc(var(--jo-safe-top,0px)+12px)] grid grid-cols-1 justify-items-center gap-2">
      <span className="jo-type-caption rounded-jo-full bg-jo-glass px-3 py-1 font-semibold text-jo-muted">{t('mm.ranked')}</span>
      {topic && <TopicChip glass topic={topic.name} category={topic.category} official={topic.official} />}
      {topic === null && <RandomTopicChip glass />}
    </div>
  )
}

/** Panneau d'un état sans recherche en cours (personne, échec, duel abandonné). */
export function StagePanel({ children }: { children: ReactNode }) {
  return <div className={cn(PANEL, 'rounded-jo-xl bg-jo-surface ring-1 ring-jo-border')}>{children}</div>
}

export type MatchmakingStageProps = {
  /** Sujet de la recherche en cours, `null` au hasard ; absent hors de la recherche. */
  topic?: TopicItem | null
  /** Joueurs décoratifs de la carte. */
  pins?: MapPlayer[]
  /** Adversaire trouvé : la carte file vers lui, puis le présente. */
  found?: boolean
  opponent?: DuelPlayerCard | null
  /** Panneau du bas pendant la recherche, et pendant le trajet vers l'adversaire. */
  searching?: ReactNode
  /** Le joueur ne cherchait pas sur cet écran : pendant le trajet, ce qui se passe. */
  announce?: string
  cancelling?: boolean
  onCancelMatch?: () => void
  /** Adversaire posé, et le temps d'annuler écoulé. */
  onSettled?: () => void
  children?: ReactNode
}

/**
 * La scène de l'appariement : la carte du monde, la recherche, puis l'adversaire trouvé. Une seule carte pour les deux, qui file de
 * l'endroit où elle en est vers lui. Il est présenté à l'arrivée ; le temps pour annuler part une fois l'épingle posée.
 */
export function MatchmakingStage({
  topic,
  pins = [],
  found = false,
  opponent,
  searching,
  announce,
  cancelling = false,
  onCancelMatch,
  onSettled,
  children,
}: MatchmakingStageProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const [arrived, setArrived] = useState(false)
  const [pinned, setPinned] = useState(false)
  if (!found && arrived) setArrived(false)
  if (!found && pinned) setPinned(false)
  const presented = found && arrived
  const settled = presented && pinned

  // La partie annulée, le face-à-face ne vient pas.
  const settle = useEffectEvent(() => onSettled?.())
  useEffect(() => {
    if (!settled || cancelling) return
    const timer = window.setTimeout(() => settle(), FOUND_MS)
    return () => window.clearTimeout(timer)
  }, [settled, cancelling])

  const name = opponent?.player.pseudonym ?? t('topic.opponent')
  const src = usePlayerAvatar(opponent?.player)
  const tier = opponent?.rating == null ? undefined : tierOf(opponent.rating)
  const meta = [
    tier ? tokens.tier[tier].label : undefined,
    opponent?.rating == null ? undefined : String(opponent.rating),
    opponent?.country ? countryName(opponent.country, language) : undefined,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="relative h-full overflow-hidden bg-jo-bg text-jo-text">
      <MatchmakingMap
        state={found ? 'found' : 'search'}
        pins={pins}
        opponent={
          found
            ? {
                name,
                src,
                ...countryPosition(opponent?.country),
                label: opponent?.player.pseudonym,
              }
            : undefined
        }
        onArrive={() => setArrived(true)}
        onPinned={() => setPinned(true)}
      />
      <Chrome topic={topic} />
      {/* Même hauteur dans les deux états : le bouton Annuler ne bouge pas. */}
      {(presented || searching || announce) && (
        <div className={cn(PANEL_RAISED, 'grid grid-cols-1 justify-items-center gap-3 text-center')}>
          {presented ? (
            <>
              <div className="jo-found-card grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-jo-lg bg-jo-surface p-4 text-left ring-1 ring-jo-border">
                <Avatar name={name} src={src} tier={tier} size="lg" />
                <div className="grid min-w-0">
                  <span className="jo-type-caption font-semibold text-jo-correct">{t('mm.found')}</span>
                  <PlayerName name={name} premium={opponent?.player.premium === true} className="jo-type-headline" />
                  <span className="jo-type-caption text-jo-muted">{meta}</span>
                </div>
                <CheckCircleIcon size={30} weight="fill" className="text-jo-correct" aria-hidden />
              </div>
              <div className="relative z-10 w-full rounded-jo-sm bg-jo-bg">
                <CountdownButton countdown={FOUND_MS} running={settled} variant="tinted" tone="destructive" size="L" full loading={cancelling} onClick={onCancelMatch}>
                  {t('mm.cancelMatch')}
                </CountdownButton>
              </div>
            </>
          ) : announce ? (
            <span className="jo-type-callout inline-flex h-11.5 items-center rounded-jo-full bg-jo-accent px-4 font-semibold text-jo-on-accent">{announce}</span>
          ) : (
            searching
          )}
        </div>
      )}
      {children}
    </div>
  )
}
