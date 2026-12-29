import { CaretRightIcon, CircleNotchIcon, type Icon } from '@phosphor-icons/react'
import type { ButtonHTMLAttributes } from 'react'
import { useT } from '@/lib/i18n'
import { cn } from '../lib/cn'
import { tierColor } from '../lib/tokens'
import type { TierCode } from '../tokens.generated'
import { Avatar, type AvatarProps } from '../atoms/avatar'
import { Button, type ButtonProps } from '../atoms/button'
import { IconButton } from '../atoms/icon-button'
import { PlayerName } from './player-name'

const PODIUM: Record<number, TierCode> = { 1: 'OR', 2: 'ARGENT', 3: 'BRONZE' }

export type PlayerRowProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'name'> & {
  name: string
  /** `PremiumBadge` après le pseudonyme. */
  premium?: boolean
  sub?: string
  src?: string
  tier?: TierCode
  presence?: AvatarProps['presence']
  /** Signalements à traiter, en pastille au bout de la ligne : staff seulement. Absente à 0, « 99+ » au-delà de 99. */
  reports?: number
  /** Place au classement. */
  rank?: number
  /** Valeur en mono à droite, par exemple un Elo. */
  trail?: string
  cta?: { label: string; variant?: ButtonProps['variant']; onClick?: () => void; loading?: boolean; disabled?: boolean }
  ctaIcon?: { icon: Icon; label: string; onClick?: () => void; loading?: boolean; disabled?: boolean }
  chevron?: boolean
  /** Ligne du joueur connecté. */
  highlight?: boolean
  /** Atténue un joueur hors ligne. */
  dimOffline?: boolean
  last?: boolean
  /** Envoi déclenché par la ligne : spinner à la place du chevron, ligne désactivée. */
  loading?: boolean
}

/** L'action nomme le joueur, sauf si son libellé le fait déjà. */
const withName = (label: string, name: string) => (label.includes(name) ? label : `${label}, ${name}`)

export function PlayerRow({
  name,
  premium = false,
  sub,
  src,
  tier,
  presence,
  reports = 0,
  rank,
  trail,
  cta,
  ctaIcon,
  chevron = false,
  highlight = false,
  dimOffline = false,
  last = false,
  loading = false,
  disabled,
  className,
  type = 'button',
  ...props
}: PlayerRowProps) {
  const t = useT()
  const podium = rank === undefined ? undefined : PODIUM[rank]
  return (
    <div
      className={cn(
        'flex items-center gap-2 pr-4',
        !last && 'border-b border-jo-border',
        highlight && 'bg-jo-warm',
        dimOffline && presence === 'offline' && 'opacity-50',
        className,
      )}
    >
      {/* Les actions restent hors du bouton de la ligne, pour ne pas imbriquer deux boutons. */}
      <button
        type={type}
        className="jo-transition jo-focus-inset flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 pl-4 text-left jo-pressed:opacity-60"
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {rank !== undefined && (
          <strong
            className={cn('jo-type-headline w-7 flex-none text-center font-mono', !podium && 'text-jo-muted')}
            style={podium ? { color: `color-mix(in oklab, ${tierColor(podium)} 50%, var(--jo-text))` } : undefined}
          >
            {rank}
          </strong>
        )}
        <Avatar name={name} src={src} tier={tier} presence={presence} size="list" />
        <span className="grid min-w-0 flex-1">
          <PlayerName name={name} premium={premium} className="jo-type-headline" />
          {sub && <span className="jo-type-caption truncate text-jo-muted">{sub}</span>}
        </span>
        {trail && <span className="jo-type-callout flex-none font-mono font-semibold">{trail}</span>}
        {reports > 0 && (
          <span
            role="img"
            aria-label={t(reports > 1 ? 'moderation.fileTodoMany' : 'moderation.fileTodoOne', { count: reports })}
            className="jo-type-caption grid h-5 min-w-5 flex-none place-items-center rounded-jo-full bg-jo-wrong px-1.5 font-semibold text-jo-on-wrong"
          >
            {reports > 99 ? '99+' : reports}
          </span>
        )}
        {loading ? (
          <CircleNotchIcon size={20} className="jo-spin flex-none text-jo-muted" aria-hidden />
        ) : (
          chevron && <CaretRightIcon size={20} className="flex-none text-jo-muted" aria-hidden />
        )}
      </button>
      {cta && (
        <Button size="S" variant={cta.variant ?? 'gray'} tone={(cta.variant ?? 'gray') === 'filled' ? 'accent' : 'neutral'} onClick={cta.onClick} loading={cta.loading} disabled={cta.disabled} aria-label={withName(cta.label, name)}>
          {cta.label}
        </Button>
      )}
      {ctaIcon && !cta && <IconButton icon={ctaIcon.icon} label={withName(ctaIcon.label, name)} variant="tinted" tone="accent" onClick={ctaIcon.onClick} loading={ctaIcon.loading} disabled={ctaIcon.disabled} />}
    </div>
  )
}
