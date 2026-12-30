import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { cn } from '../lib/cn'
import { foundLatitude, PIN_SLOTS, PIN_STAGGER_MS, pickSpot, pickSpots, type MapSpot } from '../lib/map-spots'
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
  /** Adversaire trouvé : la carte file vers lui, sans revenir en arrière, et s'y arrête. */
  opponent?: MapPlayer & MapSpot & { label?: string }
  /** La carte est arrivée sur l'adversaire : son épingle surgit, l'écran peut le présenter. */
  onArrive?: () => void
  /** Son épingle a fini de rebondir : la scène est posée. */
  onPinned?: () => void
  /** Vitesse de défilement : 1 fait le tour de la carte en 90 s. */
  speed?: number
  className?: string
}

const LOOP_SECONDS = 90
/** Démarre sur l'Amérique plutôt que sur le Pacifique. */
const START = 0.25
/** Trajet minimal vers l'adversaire, en tours de carte : en deçà, on ne verrait pas la carte partir. */
const MIN_TRAVEL = 0.25
/** Copies de la carte : un tour de défilement, puis un trajet d'un tour et quart au plus. */
const COPIES = [0, 1, 2]

const longitude = (lon: number) => (lon + 180) / 360
const latitude = (lat: number) => (90 - lat) / 180

function Pin({ player, spot, delay, found, onCycle, onDropped }: { player: MapPlayer; spot: MapSpot; delay?: number; found?: boolean; onCycle?: () => void; onDropped?: () => void }) {
  const style: CSSProperties = {
    left: `${longitude(spot.lon) * 100}%`,
    top: `${latitude(spot.lat) * 100}%`,
    animationDelay: delay === undefined ? undefined : `${delay}ms`,
  }
  return (
    <span style={style} onAnimationIteration={onCycle} onAnimationEnd={onDropped} className={cn('jo-map-position absolute h-[60px] w-12', found ? 'jo-map-drop' : 'jo-map-pin')}>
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

/**
 * Position à atteindre depuis `from` : l'adversaire au centre, sur la première copie située au moins à `MIN_TRAVEL` dans
 * le sens du défilement. `lap` est la largeur d'un tour.
 */
function travelTarget(from: number, center: number, position: number, lap: number) {
  const target = center - position * lap
  return target - Math.ceil((target - (from - MIN_TRAVEL * lap)) / lap) * lap
}

/** Fond de la recherche d'adversaire. Défile en recherche, file vers l'adversaire trouvé. */
export function MatchmakingMap({ state = 'search', pins = [], opponent, speed = 3, onArrive, onPinned, className }: MatchmakingMapProps) {
  const t = useT()
  const [spots, setSpots] = useState(() => pickSpots(PIN_SLOTS))
  // L'épingle est invisible entre deux cycles : elle change de place à ce moment-là.
  const move = (index: number) => setSpots((current) => current.map((spot, at) => (at === index ? pickSpot(current) : spot)))
  const found = state === 'found' && opponent
  const position = found ? longitude(opponent.lon) : null
  // Part de la hauteur dont la carte descend (ou monte) pour montrer un pays trop au nord ou trop au sud.
  const rise = found ? latitude(foundLatitude(opponent.lat)) - latitude(opponent.lat) : 0
  const strip = useRef<HTMLDivElement>(null)
  const [arrived, setArrived] = useState(false)
  const notify = useRef(onArrive)
  useEffect(() => {
    notify.current = onArrive
  })

  // Le trajet prend le relais du défilement là où il en est, puis la position d'arrivée est écrite sur la bande. Jamais deux
  // animations de `transform` à la fois : sur une bande de cette taille, le navigateur peut ne plus la dessiner.
  useLayoutEffect(() => {
    const element = strip.current
    if (!element || position === null) return
    const style = getComputedStyle(element)
    const from = new DOMMatrix(style.transform).m41
    const lap = element.offsetWidth / COPIES.length
    const to = travelTarget(from, element.parentElement!.clientWidth / 2, position, lap)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    element.style.animationName = 'none'
    const arrival = `translate(${to}px, ${rise * element.offsetHeight}px)`
    element.style.transform = arrival
    const travel = element.animate([{ transform: `translate(${from}px, 0px)` }, { transform: arrival }], {
      duration: still ? 0 : parseFloat(style.getPropertyValue('--jo-motion-travel-duration')),
      easing: style.getPropertyValue('--jo-motion-travel-easing').trim(),
    })
    travel.finished.then(
      () => {
        setArrived(true)
        notify.current?.()
      },
      () => {},
    )
    return () => {
      travel.cancel()
      element.style.animationName = ''
      element.style.transform = ''
      setArrived(false)
    }
  }, [position, rise])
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
          ref={strip}
          className="jo-map-scroll absolute inset-y-0 left-0 flex w-[600cqh]"
          style={{ animationDuration: `${LOOP_SECONDS / speed}s`, animationDelay: `${(-LOOP_SECONDS * START) / speed}s` }}
        >
          {COPIES.map((copy) => (
            <div key={copy} className="relative h-full w-[200cqh] flex-none">
              <div className="jo-map-land absolute inset-0 bg-jo-map-land" />
              {found && arrived ? (
                <Pin player={opponent} spot={opponent} found onDropped={copy === 0 ? onPinned : undefined} />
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
      {found && arrived && opponent.label && (
        <span className="jo-map-label jo-type-caption absolute left-1/2 mt-2 -translate-x-1/2 rounded-jo-sm bg-jo-text px-2 py-0.5 font-semibold whitespace-nowrap text-jo-bg" style={{ top: `${latitude(foundLatitude(opponent.lat)) * 100}%` }}>
          {opponent.label}
        </span>
      )}
    </div>
  )
}
