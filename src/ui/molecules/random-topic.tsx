import { CaretRightIcon, CircleNotchIcon } from '@phosphor-icons/react'
import type { ButtonHTMLAttributes } from 'react'
import { RandomTopicVisual } from '../atoms/random-topic-visual'
import { cn } from '../lib/cn'
import { useT } from '@/lib/i18n'

export type RandomTopicRowProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  /** À la place de « Tu le découvres au début de la partie ». */
  sub?: string
  /** Dernière ligne de la liste : sans filet. */
  last?: boolean
  /** Envoi déclenché par la ligne : spinner à la place du chevron, ligne désactivée. */
  loading?: boolean
}

/** « Sujet au hasard », en tête d'une liste de `TopicRow` : même gabarit. */
export function RandomTopicRow({ sub, last = false, loading = false, disabled, className, type = 'button', ...props }: RandomTopicRowProps) {
  const t = useT()
  return (
    <button
      type={type}
      className={cn('jo-transition jo-focus-inset flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left jo-pressed:bg-jo-hover', !last && 'border-b border-jo-border', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      <RandomTopicVisual />
      <span className="grid min-w-0 flex-1">
        <strong className="jo-type-headline truncate">{t('ds.randomTopic')}</strong>
        <span className="jo-type-caption truncate text-jo-muted">{sub ?? t('ds.randomTopicText')}</span>
      </span>
      {loading ? <CircleNotchIcon size={20} className="jo-spin flex-none text-jo-muted" aria-hidden /> : <CaretRightIcon size={20} className="flex-none text-jo-muted" aria-hidden />}
    </button>
  )
}

/** Le `TopicChip` d'une recherche au hasard, tant que son sujet n'est pas tiré. */
export function RandomTopicChip({ glass = false, className }: { glass?: boolean; className?: string }) {
  const t = useT()
  return (
    <span className={cn('jo-type-callout inline-flex min-h-11 max-w-full min-w-0 items-center gap-2 rounded-jo-full py-1.5 pr-4 pl-1.5 font-semibold text-jo-text', glass ? 'bg-jo-glass' : 'border border-jo-border bg-jo-surface', className)}>
      <RandomTopicVisual className="size-8 rounded-jo-full" iconSize={18} />
      <span className="truncate">{t('ds.randomTopic')}</span>
    </span>
  )
}
