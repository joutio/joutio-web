import { MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import type { CategoryCode } from '../tokens.generated'
import { TopicChip } from '../molecules/topic-chip'
import { IntroStage, shutterStyle } from './intro-stage'

export type SearchIntroProps = {
  topic: string
  category: CategoryCode
  /** La page suivante peut être dévoilée : les volets restent fermés tant que c'est faux (page chargée, ticket créé). */
  ready?: boolean
  /** Avancée du chargement, de 0 à 1, sur l'anneau autour de la loupe. */
  progress?: number
  /** Durée de fermeture et d'ouverture des volets (ms), jeton `shutter` par défaut ; au-delà de 700, le disque paraît avant la jonction. */
  shutterDuration?: number
  /** La scène est en place, la loupe attend : le moment de charger la suite, jamais avant (les volets resteraient figés). */
  onHeld?: () => void
  /** Volets rouverts : l'écran démonte la transition. Appelé aussi en mouvement réduit. */
  onComplete?: () => void
  /** Page montée derrière les volets une fois la scène en place ; sans enfants, l'appelant change de page lui-même. */
  children?: ReactNode
}

/**
 * Transition de la fiche sujet vers la recherche d'adversaire (`matchmaking.md` § 1) : la scène de `VersusIntro`, sans
 * les joueurs et avec une loupe. La page ne change qu'au milieu de la tenue, volets fermés et centre en place ; tant
 * qu'elle n'est pas prête, la séquence y reste en pause un anneau pulse autour de la loupe et un autre se remplit.
 */
export function SearchIntro({ topic, category, ready = true, progress = 0, shutterDuration, onHeld, onComplete, children }: SearchIntroProps) {
  const [held, setHeld] = useState(false)
  const [ended, setEnded] = useState(false)
  // L'anneau ne paraît que si la scène a dû attendre ; il reste alors jusqu'au repli, rempli.
  const [waited, setWaited] = useState(false)
  if (held && !ready && !waited) setWaited(true)
  // En mouvement réduit la séquence finit aussitôt, parfois avant que la page soit prête : elle l'attend quand même.
  const done = ended && ready
  const load = useRef(onHeld)
  const complete = useRef(onComplete)
  useEffect(() => {
    load.current = onHeld
    complete.current = onComplete
  })
  useEffect(() => {
    if (held) load.current?.()
  }, [held])
  useEffect(() => {
    if (done) complete.current?.()
  }, [done])
  return (
    <>
      {held && children && <div className="absolute inset-0 z-20 bg-jo-bg">{children}</div>}
      {!done && (
        <div aria-hidden style={shutterStyle(shutterDuration)} className={cn('jo-search-stage absolute inset-0 z-30 overflow-hidden text-jo-text', held && !ready && 'jo-held')}>
          <span className="jo-intro-hold" onAnimationEnd={() => setHeld(true)} />
          <span className="jo-search-end" onAnimationEnd={() => setEnded(true)} />
          <IntroStage animated plain progress={waited ? progress : undefined} waiting={held && !ready} mark={<MagnifyingGlassIcon size={34} weight="bold" />} chip={<TopicChip topic={topic} category={category} />} />
        </div>
      )}
    </>
  )
}
