import { CircleNotchIcon, type Icon } from '@phosphor-icons/react'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '../lib/cn'
import { CountBadge } from './count-badge'
import { buttonCompoundVariants, buttonVariantAxes } from './button-styles'

const iconButtonStyles = cva(
  'jo-transition jo-focus relative grid flex-none place-items-center rounded-jo-full disabled:cursor-not-allowed enabled:cursor-pointer jo-pressed:scale-[.94]',
  {
    variants: {
      ...buttonVariantAxes,
      // La zone invisible de S porte la cible tactile à 44 px sans changer le visuel.
      size: { L: 'size-12', M: 'size-11', S: 'size-9 after:absolute after:-inset-1' },
    },
    compoundVariants: [...buttonCompoundVariants],
    defaultVariants: { variant: 'plain', tone: 'neutral', size: 'M' },
  },
)

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> &
  VariantProps<typeof iconButtonStyles> & {
    ref?: Ref<HTMLButtonElement>
    icon: Icon
    /** Nom accessible, obligatoire : le bouton n'a pas de texte visible. */
    label: string
    badge?: number | 'dot'
    /** Signalements qui attendent, en rouge : pour le staff seulement. */
    reports?: number
    /** Sur une image : pastille `mediaScrim` et icône blanche (`onMedia`), dans les deux thèmes. */
    media?: boolean
    /** Action en cours : spinner à la place de l'icône, bouton désactivé. */
    loading?: boolean
  }

const ICON_SIZE = { L: 24, M: 22, S: 18 } as const

export function IconButton({
  icon: IconComponent,
  label,
  badge,
  reports = 0,
  media = false,
  loading = false,
  disabled,
  variant,
  tone,
  size,
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(iconButtonStyles({ variant, tone, size }), media && 'bg-jo-media-scrim text-jo-on-media', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <CircleNotchIcon size={ICON_SIZE[size ?? 'M']} className="jo-spin" aria-hidden />
      ) : (
        <IconComponent size={ICON_SIZE[size ?? 'M']} aria-hidden />
      )}
      {badge === 'dot' && (
        <span className="absolute top-2.5 right-2.5 size-2 rounded-jo-full bg-jo-wrong ring-2 ring-jo-bg" />
      )}
      {typeof badge === 'number' && <CountBadge count={badge} outlined className="absolute -top-0.5 -right-0.5" />}
      <CountBadge count={reports} tone="wrong" outlined className="absolute -top-0.5 -right-0.5" />
    </button>
  )
}
