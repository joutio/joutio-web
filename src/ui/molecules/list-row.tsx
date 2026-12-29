import { CaretRightIcon, CheckCircleIcon, CircleIcon, CircleNotchIcon, RadioButtonIcon, type Icon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { CountBadge } from '../atoms/count-badge'
import { SwitchTrack } from '../atoms/switch'
import { useT } from '@/lib/i18n'

export type ListRowProps = {
  label: string
  sub?: string
  icon?: Icon
  /** Visuel à gauche à la place de l'icône, par exemple un drapeau. */
  leading?: ReactNode
  control?: 'chevron' | 'toggle' | 'check' | 'radio' | 'value' | 'none'
  value?: string
  /** Libellé et aide sur une ligne, coupés par une ellipse : noms de fichiers. */
  truncate?: boolean
  /** Traitements en attente, avec `chevron` : pastille `accent` (`9+` au-delà de 9), comme `TopicRow`. Absente à 0. */
  badge?: number
  /** Signalements à traiter, avec `chevron` : la même pastille en rouge, comme `PlayerRow` et `TopicTile`. Staff seulement. */
  reports?: number
  on?: boolean
  destructive?: boolean
  strong?: boolean
  /** Dernière ligne de la liste : sans filet. */
  last?: boolean
  disabled?: boolean
  /** Action de la ligne en cours : spinner à droite (avec `toggle`, dans l'interrupteur), ligne désactivée. */
  loading?: boolean
  /** Pour `chevron`, `value` et `none`. */
  onClick?: () => void
  /** Requis avec `toggle`, `check` et `radio` : toute la ligne pilote l'état. */
  onToggle?: (on: boolean) => void
  'data-state'?: 'pressed' | 'focus'
  className?: string
}

type RowControl = NonNullable<ListRowProps['control']>

const STATE_ROLES: Partial<Record<RowControl, 'switch' | 'checkbox' | 'radio'>> = {
  toggle: 'switch',
  check: 'checkbox',
  radio: 'radio',
}

export function ListRow({
  label,
  sub,
  icon: IconComponent,
  leading,
  control = 'chevron',
  value,
  truncate = false,
  badge,
  reports,
  on = false,
  destructive = false,
  strong = false,
  last = false,
  disabled = false,
  loading = false,
  onClick,
  onToggle,
  'data-state': dataState,
  className,
}: ListRowProps) {
  const t = useT()
  const stateRole = STATE_ROLES[control]
  const SelectIcon = control === 'radio' ? (on ? RadioButtonIcon : CircleIcon) : on ? CheckCircleIcon : CircleIcon

  // Le libellé se lit en entier. L'aide aussi pour un choix (case, radio) et une ligne d'information ; ailleurs elle est tronquée.
  const clip = !truncate && (control === 'check' || control === 'radio' || control === 'none') ? 'text-pretty' : 'truncate'

  const content = (
    <>
      {leading && <span className="flex-none" aria-hidden>{leading}</span>}
      {IconComponent && (
        <IconComponent size={20} className={cn('flex-none', destructive ? 'text-jo-wrong' : 'text-jo-muted')} aria-hidden />
      )}
      {/* Face à une valeur, le libellé garde au moins son mot le plus long : c'est la valeur qui se tronque. */}
      <span className={cn('grid flex-1', value && !sub ? 'min-w-min' : 'min-w-0')}>
        <span className={cn('jo-type-body', truncate ? 'truncate' : 'text-pretty', destructive ? 'text-jo-wrong' : 'text-jo-text', strong && 'font-semibold')}>
          {label}
        </span>
        {sub && <span className={cn('jo-type-caption text-jo-muted', clip)}>{sub}</span>}
      </span>
      {loading && control !== 'toggle' && <CircleNotchIcon size={20} className="jo-spin flex-none text-jo-muted" aria-hidden />}
      {control === 'toggle' && <SwitchTrack checked={on} loading={loading} />}
      {!loading && control === 'chevron' && (
        <span className="jo-type-body flex min-w-0 items-center gap-1 text-jo-muted">
          {value && <span className="truncate">{value}</span>}
          {badge !== undefined && <CountBadge count={badge} label={t('ds.toHandle', { count: badge })} />}
          {reports !== undefined && <CountBadge count={reports} tone="wrong" label={t('ds.toHandle', { count: reports })} />}
          <CaretRightIcon size={14} className="flex-none" aria-hidden />
        </span>
      )}
      {!loading && control === 'value' && <span className="jo-type-body min-w-0 truncate text-jo-muted">{value}</span>}
      {!loading && (control === 'check' || control === 'radio') && (
        <SelectIcon size={24} weight={on ? 'fill' : 'regular'} className={cn('flex-none', on ? 'text-jo-accent-ink' : 'text-jo-muted')} aria-hidden />
      )}
    </>
  )

  return (
    <button
      type="button"
      data-state={dataState}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      role={stateRole}
      aria-checked={stateRole ? on : undefined}
      onClick={stateRole ? () => onToggle?.(control === 'radio' ? true : !on) : onClick}
      className={cn(
        'jo-transition jo-focus-inset flex w-full items-center gap-3 px-4 py-2 text-left jo-pressed:bg-jo-hover disabled:cursor-not-allowed disabled:opacity-40 enabled:cursor-pointer',
        sub ? 'min-h-16' : 'min-h-[50px]',
        !last && 'border-b border-jo-border',
        className,
      )}
    >
      {content}
    </button>
  )
}
