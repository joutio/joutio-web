import { CaretLeftIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useT } from '@/lib/i18n'
import { cn } from '../lib/cn'
import { IconButton } from '../primitives/icon-button'

/**
 * Hauteur contractuelle : 64 px sur **toutes** les plateformes (jeton `size.topBar`, `navigation.md` § MobileTopBar).
 * Un écran titré n'a pas cette barre : son titre est le grand titre de `MorphingHeader`.
 */
const BAR = 'h-[var(--jo-size-top-bar)]'

type Common = { onBack?: () => void; className?: string }

/** Écran sans titre : le retour seul. `back` nomme la page précédente par son type, jamais affiché. */
type InlineBar = Common & { variant: 'inline'; back: string }

/** Sur une image : boutons en pastille, sans fond de barre. */
type MediaBar = Common & { variant: 'media'; right?: ReactNode }

export type MobileTopBarProps = InlineBar | MediaBar

export function MobileTopBar(props: MobileTopBarProps) {
  const t = useT()
  if (props.variant === 'media') {
    return (
      <header className={cn('flex items-center justify-between px-3', BAR, props.className)}>
        <IconButton icon={CaretLeftIcon} label={t('topic.back')} media className="rtl:[&>svg]:rotate-180" onClick={props.onBack} />
        {props.right && <div className="flex gap-2">{props.right}</div>}
      </header>
    )
  }
  return (
    <header className={cn('flex items-center px-2', BAR, props.className)}>
      <IconButton icon={CaretLeftIcon} label={t('ds.backTo', { back: props.back })} className="rtl:[&>svg]:rotate-180" onClick={props.onBack} />
    </header>
  )
}
