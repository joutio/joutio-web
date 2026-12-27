import { useState, type CSSProperties } from 'react'
import { cn } from '../lib/cn'
import { PIN_SLOTS, PIN_STAGGER_MS, pickSpot, pickSpots, type MapSpot } from '../lib/map-spots'
import { tierColor } from '../lib/tokens'
import type { TierCode } from '../tokens.generated'
import { Avatar } from '../atoms/avatar'
import { useT } from '@/lib/i18n'

export type MapPlayer = {
  name: string
  tier?: TierCode
  /** Avatar illustré. Absent : avatar de base, les initiales. */
  src?: string
}

export type MatchmakingMapProps = {
  state?: 'search' | 'found'
  /** Joueurs qui apparaissent pendant la recherche, chacun à un point de terre tiré à chaque apparition. 16 au plus. */
  pins?: readonly MapPlayer[]
  /** Adversaire trouvé : la carte s'arrête sur lui. */
  opponent?: MapPlayer & MapSpot & { label?: string }
  /** Vitesse de défilement : 1 fait le tour de la carte en 90 s. */
  speed?: number
  className?: string
}

const LOOP_SECONDS = 90
/** Démarre sur l'Amérique plutôt que sur le Pacifique. */
const START = 0.25

const longitude = (lon: number) => (lon + 180) / 360
const latitude = (lat: number) => (90 - lat) / 180

function Pin({ player, spot, delay, found, onCycle }: { player: MapPlayer; spot: MapSpot; delay?: number; found?: boolean; onCycle?: () => void }) {
  const style: CSSProperties = {
    left: `${longitude(spot.lon) * 100}%`,
    top: `${latitude(spot.lat) * 100}%`,
    animationDelay: delay === undefined ? undefined : `${delay}ms`,
  }
  return (
    <span style={style} onAnimationIteration={onCycle} className={cn('jo-map-position absolute h-[60px] w-12', found ? 'jo-celebrate' : 'jo-map-pin')}>
      <span
        style={{ backgroundColor: player.tier ? tierColor(player.tier) : 'var(--jo-accent)' }}
        className="absolute inset-x-0 top-0 h-12 -rotate-45 rounded-[50%_50%_50%_4px]"
      />
      {player.src ? (
        <img src={player.src} alt="" className="absolute top-[5px] left-[5px] size-[38px] rounded-jo-full bg-jo-text object-cover" />
      ) : (
        <span className="absolute top-[5px] left-[5px]">
          <Avatar name={player.name} size="md" decorative className="size-[38px]!" />
        </span>
      )}
    </span>
  )
}

/** Fond de la recherche d'adversaire. Défile en recherche, s'arrête sur l'adversaire trouvé. */
export function MatchmakingMap({ state = 'search', pins = [], opponent, speed = 3, className }: MatchmakingMapProps) {
  const t = useT()
  const [spots, setSpots] = useState(() => pickSpots(PIN_SLOTS))
  // L'épingle est invisible entre deux cycles : elle change de place à ce moment-là.
  const move = (index: number) => setSpots((current) => current.map((spot, at) => (at === index ? pickSpot(current) : spot)))
  const found = state === 'found' && opponent
  const position = found ? longitude(opponent.lon) : 0
  // Deux copies de 200cqh : on vise celle qui laisse la carte déborder des deux côtés.
  const anchor = position < 0.5 ? position + 1 : position
  return (
    <div role="img" aria-label={found ? t('ds.opponentFound', { name: opponent.name }) : t('ds.playersMap')} className={cn('relative size-full overflow-hidden bg-jo-bg [container-type:size]', className)}>
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 35%, rgba(0, 0, 0, 0.9) 50%, rgba(0, 0, 0, 0.6) 68%, rgba(0, 0, 0, 0.25) 86%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, rgba(0, 0, 0, 0.9) 50%, rgba(0, 0, 0, 0.6) 68%, rgba(0, 0, 0, 0.25) 86%, transparent 100%)',
        }}
      >
        <div
          className={cn('absolute inset-y-0 left-0 flex w-[400cqh]', !found && 'jo-map-scroll')}
          style={
            found
              ? { transform: `translateX(calc(50cqw - ${anchor} * 200cqh))` }
              : { animationDuration: `${LOOP_SECONDS / speed}s`, animationDelay: `${(-LOOP_SECONDS * START) / speed}s` }
          }
        >
          {[0, 1].map((copy) => (
            <div key={copy} className="relative h-full w-[200cqh] flex-none">
              <div className="jo-map-land absolute inset-0 bg-jo-map-land" />
              {found ? (
                <Pin player={opponent} spot={opponent} found />
              ) : (
                pins
                  .slice(0, PIN_SLOTS)
                  .map((player, index) => (
                    // Les deux copies défilent ensemble : la première seule commande le changement de place.
                    <Pin key={player.name} player={player} spot={spots[index]!} delay={index * PIN_STAGGER_MS} onCycle={copy === 0 ? () => move(index) : undefined} />
                  ))
              )}
            </div>
          ))}
        </div>
      </div>
      {found && opponent.label && (
        <span className="jo-type-caption absolute left-1/2 mt-2 -translate-x-1/2 rounded-jo-sm bg-jo-text px-2 py-0.5 font-semibold whitespace-nowrap text-jo-bg" style={{ top: `${latitude(opponent.lat) * 100}%` }}>
          {opponent.label}
        </span>
      )}
    </div>
  )
}
