import { ShareNetworkIcon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { Button } from '../atoms/button'
import { IconButton } from '../atoms/icon-button'
import { PageDots } from '../atoms/page-dots'
import { SwipePages } from '../organisms/swipe-pages'
import { UnlockActiveContext } from '../organisms/unlock-content'
import { Screen } from './screen'
import { useT } from '@/lib/i18n'

export type UnlockSequenceProps = {
  /** Tous les déblocages (`RankPromotion`, `TitleUnlock`, `BadgeUnlock`…), à balayer. */
  slides: readonly ReactNode[]
  /** Déblocage affiché ; sur le dernier, « Voir le résultat ». */
  step?: number
  /** Déblocage atteint au balayage. */
  onStepChange?: (step: number) => void
  onContinue?: () => void
  /** Retour au résultat, sans voir la suite. */
  onBack?: () => void
  /** Partage le déblocage affiché. */
  onShare?: () => void
  className?: string
}

/**
 * Page des récompenses d'un duel, poussée sur le résultat comme le signalement : retour, points, puis Partager et
 * Continuer au pied, sans barre.
 */
export function UnlockSequence({ slides, step = 0, onStepChange, onContinue, onBack, onShare, className }: UnlockSequenceProps) {
  const t = useT()
  // Position du balayage : les points suivent le doigt.
  const [position, setPosition] = useState<number>()
  const last = step >= slides.length - 1
  return (
    <Screen
      title={t('result.rewards')}
      back={t('result.back')}
      onBack={onBack}
      compact
      className={className}
    >
      {/* Le déblocage tient entre les deux barres, sans défiler (2026-11-16) : son héros se comprime. */}
      <div className="isolate flex h-full flex-col overflow-hidden">
        {slides.length > 1 && (
          <div className="flex flex-none justify-center py-2">
            <PageDots count={slides.length} index={step} position={position} />
          </div>
        )}
        <SwipePages
          className="min-h-0 flex-1"
          value={String(step)}
          onChange={(value) => onStepChange?.(Number(value))}
          onPosition={setPosition}
          pages={slides.map((slide, index) => ({
            value: String(index),
            content: (
              <div className="flex h-full flex-col overflow-hidden">
                <UnlockActiveContext.Provider value={index === step}>{slide}</UnlockActiveContext.Provider>
              </div>
            ),
          }))}
        />
        {/* Sans barre : les actions font partie de la composition, comme sur la première page du résultat. */}
        <div className="grid flex-none grid-cols-[52px_minmax(0,1fr)] gap-2 px-5 pt-3 pb-6">
          <IconButton icon={ShareNetworkIcon} label={t('profile.share')} variant="gray" size="L" className="w-[52px] rounded-jo-sm" onClick={onShare} />
          <Button full onClick={onContinue}>
            {last ? t('ds.seeResult') : t('common.continue')}
          </Button>
        </div>
      </div>
    </Screen>
  )
}
