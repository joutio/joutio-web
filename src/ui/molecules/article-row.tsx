import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export type ArticleRowProps = {
  /** L'article lui-même, en 40 px : un avatar, une emote. */
  visual: ReactNode
  title: string
  /** Sorte d'article : « Emote ». */
  sub: string
  /** À droite : la date du gain (« 23 oct. ») ou l'avancement (« 4 / 5 »). */
  value: string
  /** Pas encore utilisable : le visuel s'éteint. */
  locked?: boolean
  /** Toute la ligne ouvre la feuille de l'article. */
  onOpen: () => void
  last?: boolean
}

/** Un article du Coffre sur une ligne, dans une carte commune. */
export function ArticleRow({ visual, title, sub, value, locked = false, onOpen, last = false }: ArticleRowProps) {
  return (
    <button type="button" onClick={onOpen} className={cn('jo-transition jo-focus-inset flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left jo-pressed:bg-jo-hover', !last && 'border-b border-jo-border')}>
      <span className={cn('grid flex-none', locked && 'opacity-50 grayscale')}>{visual}</span>
      <span className="grid min-w-0 flex-1">
        <strong className="jo-type-headline truncate">{title}</strong>
        <span className="jo-type-caption truncate text-jo-muted">{sub}</span>
      </span>
      <span className="jo-type-caption flex-none text-jo-muted tabular-nums">{value}</span>
    </button>
  )
}
