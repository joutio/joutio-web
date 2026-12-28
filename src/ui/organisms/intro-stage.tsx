import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { cn } from '../lib/cn'

export type IntroStageProps = {
  animated: boolean
  /** Couleur du halo de chaque volet (palier du joueur, gris neutre en chargement) ; sans valeur, pas de halo. */
  topGlow?: string
  bottomGlow?: string
  /** Contenu des volets : les joueurs du face-à-face ; vide pour la recherche. */
  top?: ReactNode
  bottom?: ReactNode
  /** Au centre du disque : « VS » ou la loupe. */
  mark: ReactNode
  /** Les deux volets en `surface` : sans halo pour les distinguer, celui du bas se confondrait avec la page. */
  plain?: boolean
  /** La scène a dû attendre (page ou partie pas encore prête) : un anneau se remplit autour du disque, de 0 à 1. */
  progress?: number
  /** L'anneau est plein à l'écran (remplissage terminé). */
  onFilled?: (filled: boolean) => void
  /** La scène attend encore : un anneau pulse autour du disque. */
  waiting?: boolean
}

/** La durée des volets choisie par l'appelant ; sans elle, les styles prennent le jeton `shutter`. */
export const shutterStyle = (duration?: number) => (duration === undefined ? undefined : ({ '--jo-shutter-duration': `${duration}ms` } as CSSProperties))

type PanelProps = { side: 'top' | 'bottom'; glow?: string; animated: boolean; plain?: boolean; children?: ReactNode }

function Panel({ side, glow, animated, plain, children }: PanelProps) {
  const top = side === 'top'
  return (
    <div
      className={cn('absolute inset-x-0 overflow-hidden', top ? 'top-0 bottom-1/2' : 'top-1/2 bottom-0', top || plain ? 'bg-jo-surface' : 'bg-jo-bg', animated && `jo-versus-${side}`)}
      style={glow ? { backgroundImage: `radial-gradient(circle at ${top ? '10% 90%' : '90% 10%'}, color-mix(in oklab, ${glow} 20%, transparent), transparent 65%)` } : undefined}
    >
      {children}
    </div>
  )
}

/** Scène commune de `VersusIntro` et `SearchIntro` : volets, couture, disque et anneau, sur le même minutage. */
export function IntroStage({ animated, topGlow, bottomGlow, top, bottom, mark, plain, progress, onFilled, waiting }: IntroStageProps) {
  const ring = useRef<SVGCircleElement>(null)
  // La transition du remplissage, quand il y en a une : en mouvement réduit, l'anneau est plein d'emblée.
  useEffect(() => {
    if (progress !== 1) return
    let live = true
    void Promise.allSettled(ring.current?.getAnimations().map((animation) => animation.finished) ?? []).then(() => {
      if (live) onFilled?.(true)
    })
    return () => {
      live = false
    }
  }, [progress, onFilled])
  return (
    <>
      <Panel side="top" glow={topGlow} animated={animated} plain={plain}>
        {top}
      </Panel>
      <Panel side="bottom" glow={bottomGlow} animated={animated} plain={plain}>
        {bottom}
      </Panel>
      <div className={cn('absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-jo-accent', animated && 'jo-versus-seam')} />
      <div className="absolute top-1/2 left-1/2 size-[76px] -translate-x-1/2 -translate-y-1/2">
        {animated && <span className="jo-versus-ring absolute inset-0 rounded-jo-full ring-2 ring-jo-accent" />}
        <div className={cn('jo-type-title-2 relative grid size-full place-items-center rounded-jo-full bg-jo-accent font-bold text-jo-on-accent ring-8 ring-jo-accent/15', animated && 'jo-versus-disc')}>
          {mark}
          {progress !== undefined && (
            // Dans le disque : il apparaît, se replie et disparaît avec lui.
            <svg aria-hidden viewBox="0 0 92 92" className="absolute -top-[8px] -left-[8px] size-[92px] -rotate-90 text-jo-accent">
              <circle ref={ring} cx="46" cy="46" r="42" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 * (1 - progress)} className="jo-intro-progress" />
            </svg>
          )}
        </div>
      </div>
      {waiting && <span className="jo-intro-pulse absolute top-1/2 left-1/2 -mt-[38px] -ml-[38px] size-[76px] rounded-jo-full ring-2 ring-jo-accent" />}
    </>
  )
}
