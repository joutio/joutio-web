import { DotsThreeIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'

export type RankingGapProps = {
  /** Premier et dernier rangs passés. */
  from: number
  to: number
}

/** Les rangs passés entre la fin d'un classement affiché et la ligne du joueur (`listes.md` § RankingList). */
export function RankingGap({ from, to }: RankingGapProps) {
  const t = useT()
  return (
    // Les points sont dans la colonne des rangs, qu'ils prolongent.
    <div className="flex h-10 items-center border-b border-jo-border pl-4 text-jo-muted">
      <span className="grid w-7 flex-none place-items-center">
        <DotsThreeIcon size={24} weight="bold" role="img" aria-label={t('ds.ranksSkipped', { from, to })} />
      </span>
    </div>
  )
}
