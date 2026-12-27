import { cn } from '../lib/cn'

export type PageDotsProps = {
  count: number
  /** Position courante, à partir de 0. */
  index: number
  /** Position fractionnaire d'un balayage en cours : les points suivent le doigt. Absente, ils vont à `index` en ressort. */
  position?: number
  className?: string
}

export function PageDots({ count, index, position, className }: PageDotsProps) {
  const at = position ?? index
  const following = position !== undefined
  return (
    <div role="img" aria-label={`${index + 1} sur ${count}`} className={cn('flex items-center justify-center gap-1.5', className)}>
      {Array.from({ length: count }, (_, dot) => {
        // Part de la page courante dans ce point : 1 sur elle, 0 à une page ou plus.
        const share = Math.max(0, 1 - Math.abs(at - dot))
        return (
          <span
            key={dot}
            className={cn(
              'relative h-1.5 overflow-hidden rounded-jo-xs',
              dot < at ? 'bg-jo-muted' : 'bg-jo-border',
              !following && 'transition-[width,background-color] duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none',
            )}
            style={{ width: 6 + 14 * share }}
          >
            <span
              className={cn('absolute inset-0 bg-jo-accent', !following && 'transition-opacity duration-200 motion-reduce:transition-none')}
              style={{ opacity: share }}
            />
          </span>
        )
      })}
    </div>
  )
}
