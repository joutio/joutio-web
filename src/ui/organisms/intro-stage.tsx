import type { ReactNode } from 'react'
import { cn } from '../lib/cn.ts'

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
}

type PanelProps = { side: 'top' | 'bottom'; glow?: string; animated: boolean; children?: ReactNode }

function Panel({ side, glow, animated, children }: PanelProps) {
  const top = side === 'top'
  return (
    <div
      className={cn('absolute inset-x-0 overflow-hidden', top ? 'top-0 bottom-1/2 bg-jo-surface' : 'top-1/2 bottom-0 bg-jo-bg', animated && `jo-versus-${side}`)}
      style={glow ? { backgroundImage: `radial-gradient(circle at ${top ? '10% 90%' : '90% 10%'}, color-mix(in oklab, ${glow} 20%, transparent), transparent 65%)` } : undefined}
    >
      {children}
    </div>
  )
}

/** Scène commune de `VersusIntro` et `SearchIntro` : volets, couture, disque, anneau et pastille, sur le même minutage. */
export function IntroStage({ animated, topGlow, bottomGlow, top, bottom, mark, chip }: IntroStageProps) {
  return (
    <>
      <Panel side="top" glow={topGlow} animated={animated}>
        {top}
      </Panel>
      <Panel side="bottom" glow={bottomGlow} animated={animated}>
        {bottom}
      </Panel>
      <div className={cn('absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-jo-accent', animated && 'jo-versus-seam')} />
      <div className="absolute top-1/2 left-1/2 size-[76px] -translate-x-1/2 -translate-y-1/2">
        {animated && <span className="jo-versus-ring absolute inset-0 rounded-jo-full ring-2 ring-jo-accent" />}
        <div className={cn('jo-type-title-2 grid size-full place-items-center rounded-jo-full bg-jo-accent font-bold text-jo-on-accent ring-8 ring-jo-accent/15', animated && 'jo-versus-disc')}>
          {mark}
        </div>
      </div>
      <div className="absolute inset-x-0 top-[calc(50%+54px)] flex justify-center">
        <div className={cn(animated && 'jo-versus-chip')}>{chip}</div>
      </div>
    </>
  )
}
