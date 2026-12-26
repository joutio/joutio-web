import { MagnifyingGlassIcon, XCircleIcon } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { Button } from './button'
import { useT } from '@/lib/i18n'

export type SearchFieldProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Nom accessible. */
  label?: string
  /** Affiche « Annuler » pendant la saisie. */
  onCancel?: () => void
  /** Force l'état actif pour la documentation. */
  active?: boolean
  className?: string
}

export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  onCancel,
  active = false,
  className,
}: SearchFieldProps) {
  const t = useT()
  const [focused, setFocused] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const engaged = active || focused || value !== ''

  return (
    <div className={cn('flex w-full items-center gap-2', className)}>
      <div
        className={cn(
          'jo-transition flex h-11 min-w-0 flex-1 items-center gap-2 rounded-jo-full bg-jo-raised px-4 ring-jo-accent ring-inset focus-within:ring-2',
          active && 'ring-2',
        )}
      >
        <MagnifyingGlassIcon size={20} className="flex-none text-jo-muted" aria-hidden />
        <input
          ref={input}
          type="search"
          aria-label={label ?? t('home.search')}
          value={value}
          placeholder={placeholder ?? t('home.search')}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') event.currentTarget.parentElement?.parentElement?.querySelector<HTMLButtonElement>('[data-jo-search-cancel]')?.click()
          }}
          className="jo-type-body min-w-0 flex-1 bg-transparent text-jo-text outline-none placeholder:text-jo-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {value !== '' && (
          <button type="button" aria-label={t('titles.clearSearch')} onClick={() => {
              onChange('')
              input.current?.focus()
            }} className="jo-focus relative flex-none cursor-pointer rounded-jo-full text-jo-muted after:absolute after:-inset-[13px]">
            <XCircleIcon size={18} weight="fill" aria-hidden />
          </button>
        )}
      </div>
      {onCancel && engaged && (
        <Button
          variant="plain"
          size="S"
          // Sans marge propre : « Annuler » s'aligne sur la marge de l'écran et laisse sa largeur au champ. La zone de
          // toucher déborde sur les côtés.
          className="px-0 after:-inset-x-2"
          data-jo-search-cancel=""
          // Le champ garde le focus jusqu'au toucher : sinon « Annuler » disparaît avant d'être pressé.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onCancel()
            input.current?.blur()
          }}
        >
          {t('topic.cancel')}
        </Button>
      )}
    </div>
  )
}
