import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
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

  // Onglets cachés de chaque côté : un repère les annonce.
  const [more, setMore] = useState({ left: false, right: false })
  const measure = () => {
    const element = container.current
    if (!element) return
    const left = element.scrollLeft > 1
    const right = element.scrollWidth - element.clientWidth - element.scrollLeft > 1
    setMore((current) => (current.left === left && current.right === right ? current : { left, right }))
  }
  useEffect(() => {
    const element = container.current
    if (!scrollable || !element) return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [scrollable, options.length])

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

  const rail = (
    <div
      ref={container}
      onKeyDown={onKeyDown}
      onScroll={scrollable ? measure : undefined}
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      style={scrollable ? undefined : { gridTemplateColumns: `repeat(${options.length}, minmax(max-content, 1fr))` }}
      // `contain` : la largeur des options ne remonte pas au parent, la barre défile dans la place donnée.
      className={cn('h-11 w-full gap-0.5 rounded-jo-md bg-jo-raised p-1', scrollable ? 'jo-no-scrollbar relative flex overflow-x-auto [contain:inline-size]' : 'grid', !scrollable && className)}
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
              // Défilante : un onglet fait au moins le tiers du rail (comme les trois de l'Accueil) ; un libellé plus long garde sa largeur.
              'px-1.5', scrollable && 'min-w-max flex-[1_0_calc((100%_-_4px)/3)]',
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
  if (!scrollable) return rail
  return (
    <div className={cn('relative w-full min-w-0', className)}>
      {rail}
      <MoreTabs side="left" shown={more.left} />
      <MoreTabs side="right" shown={more.right} />
    </div>
  )
}

/** Fondu et chevron au bord du rail : d'autres onglets attendent de ce côté. Décoratif, le clic passe dessous. */
function MoreTabs({ side, shown }: { side: 'left' | 'right'; shown: boolean }) {
  const Caret = side === 'left' ? CaretLeftIcon : CaretRightIcon
  const caret = useRef<HTMLSpanElement>(null)
  // À l'apparition, le chevron montre le sens quelques fois puis se tient tranquille.
  useEffect(() => {
    if (!shown || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const away = side === 'left' ? -3 : 3
    const nudge = caret.current?.animate?.({ transform: ['translateX(0)', `translateX(${away}px)`, 'translateX(0)'] }, { duration: 740, iterations: 3, easing: 'ease-in-out' })
    return () => nudge?.cancel()
  }, [shown, side])
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none transition-opacity motion-reduce:transition-none absolute inset-y-0 flex w-11 items-center from-jo-raised from-35% to-transparent px-1 text-jo-muted',
        shown ? 'opacity-100 duration-200 ease-out' : 'opacity-0 duration-150 ease-in',
        side === 'left' ? 'left-0 justify-start rounded-l-jo-md bg-linear-to-r' : 'right-0 justify-end rounded-r-jo-md bg-linear-to-l',
      )}
    >
      {/* Entrée en ressort depuis le bord, sortie plus brève et sans rebond ; le va-et-vient porte sur le chevron seul. */}
      <span
        className={cn(
          'flex size-6 items-center justify-center rounded-jo-full bg-jo-surface/60 transition-transform motion-reduce:transition-none',
          shown ? 'translate-x-0 scale-100 duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]' : cn('scale-50 duration-150 ease-in', side === 'left' ? '-translate-x-2' : 'translate-x-2'),
        )}
      >
        <span ref={caret} className="flex">
          <Caret size={12} weight="bold" />
        </span>
      </span>
    </span>
  )
}
