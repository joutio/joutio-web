import { cn } from '../lib/cn'

/** Témoin façon « REC » : ce qui est en direct tant que l'écran est ouvert. Il bat, fixe en mouvement réduit. Toujours à côté d'un mot, un seul par écran. */
export function LiveDot({ className }: { className?: string }) {
  return <span aria-hidden className={cn('jo-live inline-block size-2 flex-none rounded-jo-full bg-jo-wrong', className)} />
}
