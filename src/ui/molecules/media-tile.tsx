import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../lib/cn'

export type MediaTileProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  src: string
  /** Où l'image est utilisée. */
  label: string
  /** Date ou taille, selon le tri. */
  sub: string
  /** Non utilisée : point rouge sur le coin gauche, là où `TopicTile` porte les signalements. `label` le dit aussi en toutes lettres. */
  unused?: boolean
}

/** Image stockée, dans la grille du staff : la vignette carrée, puis où elle est utilisée. */
export function MediaTile({ src, label, sub, unused = false, className, type = 'button', ...props }: MediaTileProps) {
  return (
    <button
      type={type}
      className={cn('jo-transition jo-focus grid w-full min-w-0 cursor-pointer gap-1 rounded-jo-md text-left text-jo-text jo-pressed:scale-[.98]', className)}
      {...props}
    >
      <span className="relative mb-1 block aspect-square">
        <img src={src} alt="" loading="lazy" className="size-full rounded-jo-md bg-jo-raised object-cover" />
        {unused && <span aria-hidden className="absolute -top-1 -left-1 size-3.5 rounded-jo-full bg-jo-wrong ring-2 ring-jo-bg" />}
      </span>
      <span className="jo-type-callout truncate">{label}</span>
      <span className="jo-type-caption truncate text-jo-muted">{sub}</span>
    </button>
  )
}
