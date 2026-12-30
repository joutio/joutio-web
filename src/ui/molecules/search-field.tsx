import { MagnifyingGlassIcon, XCircleIcon } from '@phosphor-icons/react'
import { useRef, type RefObject } from 'react'
import { cn } from '../lib/cn'
import { useT } from '@/lib/i18n'

export type SearchFieldProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Nom accessible. */
  label?: string
  /** Entrée : le clavier se range, le texte reste. */
  onSubmit?: () => void
  /** Force l'état actif pour la documentation. */
  active?: boolean
  inputRef?: RefObject<HTMLInputElement | null>
  className?: string
}

export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  onSubmit,
  active = false,
  inputRef,
  className,
}: SearchFieldProps) {
  const t = useT()
  const own = useRef<HTMLInputElement>(null)
  const input = inputRef ?? own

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
          enterKeyHint="search"
          onKeyDown={(event) => {
            // Entrée peut aussi valider un mot en cours de composition.
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            onSubmit?.()
            event.currentTarget.blur()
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
    </div>
  )
}
