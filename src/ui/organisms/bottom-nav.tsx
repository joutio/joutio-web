import type React from 'react'
import type { Icon } from '@phosphor-icons/react'
import { CountBadge } from '../atoms/count-badge'
import { cn } from '../lib/cn'
import { HOLD_DELAY_MS, HOLD_MS, useHold } from '../lib/use-hold'
import { useT } from '@/lib/i18n'

export type BottomNavItem<K extends string> = {
  key: K
  label: string
  icon: Icon
  badge?: number
  /** Signalements qui attendent, en rouge : pour le staff seulement. */
  reports?: number
}

/** Bouton rond posé dans une encoche, au milieu des onglets : une action, jamais un onglet actif. */
export type BottomNavAction = {
  label: string
  icon: Icon
  /** Le joueur est partant : l'éclair clignote, du jaune au gris. Gris sinon. */
  ready?: boolean
  /** Joueurs qui attendent un adversaire, en pastille ; absente à 0. */
  count?: number
  /** Lu à la place du libellé par un lecteur d'écran (« Jouer, 3 joueurs attendent »). */
  description: string
  onClick?: () => void
  /** Appui long ; ce qu'il fait doit aussi se trouver sur l'écran que l'appui court ouvre. */
  onHold?: () => void
  /** L'appui long en cours, de 0 à 1, pour ouvrir quelque chose avec lui ; `undefined` quand le doigt se lève. */
  onHoldProgress?: (progress: number | undefined) => void
}

export type BottomNavProps<K extends string> = {
  items: readonly BottomNavItem<K>[]
  /** Bas du rail, en largeur « regular » seulement (Modération, Réglages) : la barre du téléphone ne les montre pas. */
  railItems?: readonly BottomNavItem<K>[]
  active: K
  /** Au milieu des onglets, qui sont en nombre pair. */
  action: BottomNavAction
  onChange?: (key: K) => void
  className?: string
}

/** Encoche de 39 px de rayon autour d'un bouton de 28 px et de sa bordure de 5 px, aux épaules arrondies à 10 px. */
const NOTCH = 'M0 .5H8.43A10 10 0 0 1 18.34 9.17A39 39 0 0 0 95.66 9.17A10 10 0 0 1 105.57 .5H114'

/** Fond de la barre, creusé au milieu : rien dans l'encoche, la page s'y voit (`ScreenFrame`). Le rail, lui, garde un fond plein. */
function NotchedBackground() {
  return (
    <>
      <span aria-hidden className="absolute inset-0 -z-10 hidden jo-glass jo-regular:block" />
      <span aria-hidden className="absolute inset-0 -z-10 flex jo-regular:hidden">
        <span className="flex-1 border-t border-jo-border jo-glass" />
        <span className="-mx-px flex w-[114px] flex-none flex-col">
          <svg viewBox="0 0 114 80" className="h-20 w-full flex-none">
            <path d={`${NOTCH}V80H0Z`} fill="var(--jo-bg)" />
            <path d={`${NOTCH}V80H0Z`} fill="var(--jo-glass)" />
            <path d={NOTCH} fill="none" stroke="var(--jo-border)" />
          </svg>
          <span className="-mt-px flex-1 jo-glass" />
        </span>
        <span className="flex-1 border-t border-jo-border jo-glass" />
      </span>
    </>
  )
}

/** Dans le rail, chaque icône tient dans la même pastille : le fond dit l'onglet actif, le survol, ou l'éclair allumé. */
const RAIL_PILL = 'jo-regular:h-8 jo-regular:w-14 jo-regular:rounded-jo-full'

/** Au coin de l'icône ; dans le rail, au coin de sa pastille, sans couvrir l'icône. */
const BADGE = 'absolute top-[14px] left-[calc(50%+4px)] jo-regular:top-0.5 jo-regular:left-[calc(50%+10px)]'

/** L'icône de l'éclair. Partant, il clignote du jaune plein au gris plein. */
function ActionIcon({ icon: IconComponent, size, ready }: Pick<BottomNavAction, 'icon' | 'ready'> & { size: number }) {
  return (
    <>
      <IconComponent size={size} weight="fill" aria-hidden />
      {ready && (
        <span aria-hidden className="jo-ready absolute inset-0 grid place-items-center rounded-jo-full bg-jo-accent text-jo-on-accent">
          <IconComponent size={size} weight="fill" />
        </span>
      )}
    </>
  )
}

/** Téléphone : un disque dans l'encoche, au milieu des onglets. */
function CenterAction({ label, icon, ready = false, count = 0, description, onClick, onHold, onHoldProgress }: BottomNavAction) {
  const { holding, handlers } = useHold({ onPress: onClick, onHold, onHoldProgress })
  return (
    <button
      type="button"
      aria-label={description}
      {...handlers}
      className="jo-focus group relative grid h-20 flex-none cursor-pointer touch-manipulation select-none content-end justify-items-center gap-1 pb-[18px] text-jo-muted jo-regular:hidden"
    >
      {/* Bordure de la couleur de la barre : elle détache le disque de la page qui défile dessous. Un appui long la remplit. */}
      <span aria-hidden className="jo-transition absolute -top-[29px] left-1/2 size-[66px] -translate-x-1/2 rounded-jo-full jo-glass group-active:scale-[.94]">
        {holding && (
          <svg viewBox="0 0 66 66" className="size-full -rotate-90">
            <circle
              cx="33"
              cy="33"
              r="30.5"
              fill="none"
              stroke="var(--jo-accent)"
              strokeWidth="5"
              pathLength="1"
              className="jo-hold"
              style={{ animationDuration: `${HOLD_MS - HOLD_DELAY_MS}ms`, animationDelay: `${HOLD_DELAY_MS}ms` }}
            />
          </svg>
        )}
      </span>
      <span className="jo-transition absolute -top-6 left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-jo-full bg-jo-raised text-jo-muted group-active:scale-[.94]">
        <ActionIcon icon={icon} size={28} ready={ready} />
      </span>
      <CountBadge count={count} outlined className="absolute -top-7 left-[calc(50%+12px)]" />
      <span className={cn('jo-type-caption', ready && 'font-semibold text-jo-text')}>{label}</span>
    </button>
  )
}

/** Rail : au gabarit des onglets, seul entre la navigation du haut et les réglages du bas. */
function RailAction({ label, icon, ready = false, count = 0, description, onClick, onHold, onHoldProgress }: BottomNavAction) {
  const { handlers } = useHold({ onPress: onClick, onHold, onHoldProgress })
  return (
    <button
      type="button"
      aria-label={description}
      {...handlers}
      className="jo-transition jo-focus group my-auto hidden h-[68px] flex-none cursor-pointer touch-manipulation select-none content-center justify-items-center gap-1 text-jo-muted jo-pressed:scale-[.94] jo-regular:grid"
    >
      <span className={cn('jo-transition relative grid place-items-center', RAIL_PILL, ready ? 'bg-jo-raised' : 'group-hover:bg-jo-hover')}>
        <ActionIcon icon={icon} size={20} ready={ready} />
        <CountBadge count={count} outlined className="absolute -top-1 -right-1" />
      </span>
      <span className={cn('jo-type-caption', ready && 'font-semibold text-jo-text')}>{label}</span>
    </button>
  )
}

export function BottomNav<K extends string>({ items, railItems = [], active, action, onChange, className }: BottomNavProps<K>) {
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
          'jo-transition jo-focus group relative grid h-20 flex-none jo-regular:h-[68px] cursor-pointer content-center justify-items-center gap-1 jo-pressed:scale-[.94]',
          isActive ? 'text-jo-accent-ink' : 'text-jo-muted',
          className,
        )}
      >
        <span className={cn('jo-transition grid place-items-center', RAIL_PILL, isActive ? 'jo-regular:bg-jo-raised' : 'jo-regular:group-hover:bg-jo-hover')}>
          <IconComponent size={24} weight={isActive ? 'fill' : 'regular'} aria-hidden />
        </span>
        <span className={cn('jo-type-caption', isActive && 'font-semibold')}>{label}</span>
        {badge !== undefined && <CountBadge count={badge} outlined className={BADGE} />}
        <CountBadge count={reports} tone="wrong" outlined className={BADGE} />
      </button>
    )
  }
  const middle = items.length / 2
  return (
    <nav
      aria-label={t('ds.mainNav')}
      style={{ '--jo-nav-count': items.length + 1 } as React.CSSProperties}
      className={cn(
        // L'éclair dépasse sur le contenu : il passe devant ses blocs collés, derrière les feuilles.
        'relative z-[13] grid flex-none grid-cols-[repeat(var(--jo-nav-count),minmax(0,1fr))] px-2 pb-[var(--jo-safe-bottom,0px)]',
        // Largeur « regular » (cadre web paysage, `jo-regular`, 2026-11-16) : rail vertical de 88 px à gauche, onglets
        // empilés en haut, filet à droite. La hauteur rendue au contenu manque le plus en paysage (626 px).
        'jo-regular:flex jo-regular:w-[88px] jo-regular:flex-col jo-regular:gap-1 jo-regular:border-r jo-regular:border-jo-border jo-regular:px-0 jo-regular:pt-[calc(var(--jo-safe-top,0px)+12px)] jo-regular:pb-[calc(var(--jo-safe-bottom,0px)+12px)]',
        className,
      )}
    >
      <NotchedBackground />
      {items.slice(0, middle).map((item) => tab(item))}
      <CenterAction {...action} />
      {items.slice(middle).map((item) => tab(item))}
      <RailAction {...action} />
      {railItems.map((item) => tab(item, 'hidden jo-regular:grid'))}
    </nav>
  )
}
