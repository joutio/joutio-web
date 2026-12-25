import { useEffect, useRef, type KeyboardEvent } from 'react'
import { cn } from '../lib/cn'

export type SegmentedOption<T extends string> = {
  value: T
  label: string
  /** Ce qui attend dans cet onglet, en pastille après le libellé (`9+`) ; absente à 0. */
  badge?: number
  /** Force un état pour la documentation. */
  state?: 'pressed' | 'focus'
}

export type SegmentedProps<T extends string> = {
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  /** Options à leur largeur et défilement horizontal, pour les longues listes d'onglets. */
  scrollable?: boolean
  /** La barre change de page (onglets) : rôles `tablist` et `tab`. Sans, c'est un choix exclusif (radio). */
  tabs?: boolean
  className?: string
}

export function Segmented<T extends string>({ options, value, onChange, label, scrollable = false, tabs = false, className }: SegmentedProps<T>) {
  const container = useRef<HTMLDivElement>(null)

  // Garde l'option active visible, sans bouger le scroll vertical de la page.
  useEffect(() => {
    const element = container.current
    const active = element?.querySelector<HTMLElement>('[aria-selected="true"], [aria-checked="true"]')
    if (!scrollable || !element || !active) return
    const left = active.offsetLeft - (element.clientWidth - active.offsetWidth) / 2
    element.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [scrollable, value])

  // Motif radio : une seule tabulation, les flèches sélectionnent l'option voisine.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    const index = options.findIndex((option) => option.value === value)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : step === undefined ? -1 : (index + step + options.length) % options.length
    const option = options[next]
    if (!option) return
    event.preventDefault()
    onChange(option.value)
    container.current?.querySelectorAll<HTMLElement>('[role="tab"], [role="radio"]')[next]?.focus()
  }

  return (
    <div
      ref={container}
      onKeyDown={onKeyDown}
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      style={scrollable ? undefined : { gridTemplateColumns: `repeat(${options.length}, minmax(max-content, 1fr))` }}
      // `contain` : la largeur des options ne remonte pas au parent, la barre défile dans la place donnée.
      className={cn('h-11 w-full gap-0.5 rounded-jo-md bg-jo-raised p-1', scrollable ? 'jo-no-scrollbar relative flex overflow-x-auto [contain:inline-size]' : 'grid', className)}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role={tabs ? 'tab' : 'radio'}
            aria-selected={tabs ? selected : undefined}
            aria-checked={tabs ? undefined : selected}
            tabIndex={selected ? 0 : -1}
            data-state={option.state}
            onClick={() => onChange(option.value)}
            className={cn(
              'jo-type-callout jo-transition jo-focus h-9 cursor-pointer rounded-jo-sm whitespace-nowrap jo-pressed:opacity-60',
              // Parts égales ; un libellé plus long que sa part garde sa largeur, et la barre ne défile que si tout ne tient pas.
              'px-1.5', scrollable && 'min-w-max flex-1',
              selected ? 'bg-jo-surface font-semibold text-jo-text' : 'text-jo-muted',
            )}
          >
            {option.label}
            {!!option.badge && (
              <span className="jo-type-caption ml-1.5 inline-block h-[18px] min-w-[18px] rounded-jo-full bg-jo-accent px-1 text-center align-middle leading-[18px] font-semibold text-jo-on-accent">
                {option.badge > 9 ? '9+' : option.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
