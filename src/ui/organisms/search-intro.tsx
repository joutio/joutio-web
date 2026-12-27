import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import type { CategoryCode } from '../tokens.generated'
import { TopicChip } from '../molecules/topic-chip'
import { IntroStage } from './intro-stage'

export type SearchIntroProps = {
  topic: string
  category: CategoryCode
  /** La page suivante peut être dévoilée : les volets restent fermés tant que c'est faux (page chargée, ticket créé). */
  ready?: boolean
  /** Volets fermés, centre en place : le moment de changer la page dessous. */
  onCovered?: () => void
  /** Volets rouverts : l'écran démonte la transition. Appelé aussi en mouvement réduit. */
  onComplete?: () => void
  /** Page montée derrière les volets une fois fermés ; sans enfants, l'appelant change de page lui-même. */
  children?: ReactNode
}

/**
 * Transition de la fiche sujet vers la recherche d'adversaire (`matchmaking.md` § 1) : la scène de `VersusIntro`, sans
 * les joueurs et avec une loupe. La page change derrière les volets fermés ; tant qu'elle n'est pas prête, la séquence
 * se met en pause au milieu de la tenue et un anneau pulse autour de la loupe.
 */
export function SearchIntro({ topic, category, ready = true, onCovered, onComplete, children }: SearchIntroProps) {
  const [covered, setCovered] = useState(false)
  const [held, setHeld] = useState(false)
  const [ended, setEnded] = useState(false)
  // En mouvement réduit la séquence finit aussitôt, parfois avant que la page soit prête : elle l'attend quand même.
  const done = ended && ready
  const complete = useRef(onComplete)
  useEffect(() => {
    complete.current = onComplete
  })
  useEffect(() => {
    if (done) complete.current?.()
  }, [done])
  return (
    <>
      {covered && children && <div className="absolute inset-0 z-20 bg-jo-bg">{children}</div>}
      {!done && (
        <div aria-hidden className={cn('jo-search-stage absolute inset-0 z-30 overflow-hidden text-jo-text', held && !ready && 'jo-held')}>
          <span
            className="jo-versus-cover"
            onAnimationEnd={() => {
              setCovered(true)
              onCovered?.()
            }}
          />
          <span className="jo-intro-hold" onAnimationEnd={() => setHeld(true)} />
          <span className="jo-search-end" onAnimationEnd={() => setEnded(true)} />
          <IntroStage animated plain waiting={held && !ready} mark={<MagnifyingGlassIcon size={34} weight="bold" />} chip={<TopicChip topic={topic} category={category} />} />
        </div>
      )}
    </>
  )
}
