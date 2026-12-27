import type { ReactNode } from 'react'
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
  /** Sous le disque. */
  chip: ReactNode
  /** Les deux volets en `surface` : sans halo pour les distinguer, celui du bas se confondrait avec la page. */
  plain?: boolean
  /** La scène attend (page ou partie pas encore prête) : un anneau pulse autour du disque. */
  waiting?: boolean
}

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

/** Scène commune de `VersusIntro` et `SearchIntro` : volets, couture, disque, anneau et pastille, sur le même minutage. */
export function IntroStage({ animated, topGlow, bottomGlow, top, bottom, mark, chip, plain, waiting }: IntroStageProps) {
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
        <div className={cn('jo-type-title-2 grid size-full place-items-center rounded-jo-full bg-jo-accent font-bold text-jo-on-accent ring-8 ring-jo-accent/15', animated && 'jo-versus-disc')}>
          {mark}
        </div>
      </div>
      {waiting && <span className="jo-intro-pulse absolute top-1/2 left-1/2 -mt-[38px] -ml-[38px] size-[76px] rounded-jo-full ring-2 ring-jo-accent" />}
      {/* Au-dessus de tout anneau. */}
      <div className="absolute inset-x-0 top-[calc(50%+54px)] z-10 flex justify-center">
        <div className={cn(animated && 'jo-versus-chip')}>{chip}</div>
      </div>
    </>
  )
}
