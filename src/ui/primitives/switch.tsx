import { CircleNotchIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'

/** Piste et curseur, sans comportement : pour un parent déjà interactif, comme ListRow. */
export function SwitchTrack({ checked, loading = false }: { checked: boolean; loading?: boolean }) {
  return (
    <span className={cn('jo-transition block h-[31px] w-[51px] flex-none rounded-jo-full p-0.5', checked ? 'bg-jo-accent' : 'bg-jo-hover')}>
      {/* Le curseur reste blanc dans les deux thèmes. */}
      <span
        className={cn('jo-transition grid size-[27px] place-items-center rounded-jo-full bg-jo-on-media', checked && 'translate-x-5')}
      >
        {loading && <CircleNotchIcon size={18} weight="bold" className="jo-spin text-jo-muted" aria-hidden />}
      </span>
    </span>
  )
}

export type SwitchProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  disabled?: boolean
  /** Réglage en cours d'envoi : spinner dans le curseur, interrupteur inactif, état servi inchangé. */
  loading?: boolean
  /** Force le focus pour la documentation. */
  'data-state'?: 'focus'
  className?: string
}

export function Switch({ checked, onChange, label, disabled = false, loading = false, 'data-state': dataState, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-state={dataState}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={() => onChange(!checked)}
      className={cn(
        'jo-focus relative block flex-none rounded-jo-full after:absolute after:inset-x-0 after:-inset-y-2 disabled:cursor-not-allowed enabled:cursor-pointer',
        !loading && 'disabled:opacity-40',
        className,
      )}
    >
      <SwitchTrack checked={checked} loading={loading} />
    </button>
  )
}
