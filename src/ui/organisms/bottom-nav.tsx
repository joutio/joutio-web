import type React from 'react'
import type { Icon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { CountBadge } from '../atoms/count-badge'
import { useT } from '@/lib/i18n'

export type BottomNavItem<K extends string> = {
  key: K
  label: string
  icon: Icon
  badge?: number
  /** Signalements qui attendent, en rouge : pour le staff seulement. */
  reports?: number
}

export type BottomNavProps<K extends string> = {
  items: readonly BottomNavItem<K>[]
  /** Bas du rail, en largeur « regular » seulement (Modération, Réglages) : la barre du téléphone ne les montre pas. */
  railItems?: readonly BottomNavItem<K>[]
  active: K
  onChange?: (key: K) => void
  className?: string
}

export function BottomNav<K extends string>({ items, railItems = [], active, onChange, className }: BottomNavProps<K>) {
  const t = useT()
  const tab = ({ key, label, icon: IconComponent, badge, reports = 0 }: BottomNavItem<K>, className?: string) => {
    const isActive = key === active
    return (
      <button
        key={key}
        type="button"
        aria-current={isActive ? 'page' : undefined}
        aria-label={badge ? t('ds.navNew', { label, count: badge > 9 ? t('ds.moreThan9') : badge }) : undefined}
        onClick={() => onChange?.(key)}
        className={cn(
          'jo-transition jo-focus relative grid h-20 flex-none jo-regular:h-[68px] cursor-pointer content-center justify-items-center gap-1 jo-pressed:scale-[.94]',
          isActive ? 'text-jo-accent-ink' : 'text-jo-muted',
          className,
        )}
      >
        <IconComponent size={24} weight={isActive ? 'fill' : 'regular'} aria-hidden />
        <span className={cn('jo-type-caption', isActive && 'font-semibold')}>{label}</span>
        {badge !== undefined && <CountBadge count={badge} outlined className="absolute top-[14px] left-[calc(50%+4px)]" />}
        <CountBadge count={reports} tone="wrong" outlined className="absolute top-[14px] left-[calc(50%+4px)]" />
      </button>
    )
  }
  return (
    <nav
      aria-label={t('ds.mainNav')}
      style={{ '--jo-nav-count': items.length } as React.CSSProperties}
      className={cn(
        'grid flex-none grid-cols-[repeat(var(--jo-nav-count),minmax(0,1fr))] border-t border-jo-border jo-glass px-2 pb-[var(--jo-safe-bottom,0px)]',
        // Largeur « regular » (cadre web paysage, `jo-regular`, 2026-11-16) : rail vertical de 88 px à gauche, onglets
        // empilés en haut, filet à droite. La hauteur rendue au contenu manque le plus en paysage (626 px).
        'jo-regular:flex jo-regular:w-[88px] jo-regular:flex-col jo-regular:gap-1 jo-regular:border-t-0 jo-regular:border-r jo-regular:px-0 jo-regular:pt-[calc(var(--jo-safe-top,0px)+12px)] jo-regular:pb-[calc(var(--jo-safe-bottom,0px)+12px)]',
        className,
      )}
    >
      {items.map((item) => tab(item))}
      {railItems.map((item, index) => tab(item, cn('hidden jo-regular:grid', index === 0 && 'mt-auto')))}
    </nav>
  )
}
