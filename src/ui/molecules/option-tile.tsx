import { LockSimpleIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { initials } from '../lib/initials'
import { useT } from '@/lib/i18n'

export type OptionTileProps = {
  label: string
  /** Absente : les initiales de `name`, l'avatar de base. */
  image?: string
  name?: string
  selected?: boolean
  /** Pas encore utilisable : grisée, avec un cadenas. La toucher ne choisit rien, elle appelle `onLocked`. */
  locked?: boolean
  onSelect?: () => void
  onLocked?: () => void
  className?: string
}

/** Choix visuel d'une option, à placer dans un `radiogroup`. Libellé sur deux lignes au plus : il reste lisible. */
export function OptionTile({ label, image, name = label, selected = false, locked = false, onSelect, onLocked, className }: OptionTileProps) {
  const t = useT()
  return (
    <button
      type="button"
      {...(locked ? { 'aria-haspopup': 'dialog', 'aria-label': `${label}, ${t('common.locked')}` } : { role: 'radio', 'aria-checked': selected })}
      onClick={locked ? onLocked : onSelect}
      className={cn('jo-transition jo-focus grid min-w-0 cursor-pointer justify-items-center gap-1 rounded-jo-md bg-jo-surface p-2 jo-pressed:scale-[.98]', selected && 'ring-2 ring-jo-accent ring-inset', className)}
    >
      <span className="relative block aspect-square w-full">
        {image ? (
          <img src={image} alt="" className={cn('size-full rounded-jo-sm object-cover', locked && 'opacity-50 grayscale')} />
        ) : (
          <span aria-hidden className="jo-type-title1 grid size-full place-items-center rounded-jo-sm bg-jo-raised text-jo-muted">
            {initials(name)}
          </span>
        )}
        {locked && (
          <span aria-hidden className="absolute right-1 bottom-1 grid size-6 place-items-center rounded-jo-full bg-jo-text text-jo-bg">
            <LockSimpleIcon weight="fill" size={14} />
          </span>
        )}
      </span>
      <span className={cn('jo-type-caption line-clamp-2 w-full text-center break-words', selected ? 'font-semibold text-jo-text' : 'text-jo-muted')}>{label}</span>
    </button>
  )
}
