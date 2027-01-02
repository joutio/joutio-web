import { CaretRightIcon } from '@phosphor-icons/react'
import { formatNumber } from '@joutio/client/core/i18n'
import { useLanguageStore, useT } from '@/lib/i18n'
import { EndRow } from '../atoms/end-row'

export type SeeAllRowProps = {
  /** Éléments de la liste complète, et ceux que l'aperçu montre déjà. S'il montre tout, la ligne n'existe pas. */
  total: number
  shown: number
  /** Ce que la page liste. */
  noun: 'games' | 'titles' | 'rewards' | 'challenges'
  /** Dernière ligne d'une carte qui existe déjà. Sinon, la ligne est sa propre carte. */
  attached?: boolean
  onClick?: () => void
}

/** Fin d'un aperçu : ouvre la page de la liste complète, « Voir les 1 255 parties ». La suite d'une liste, sur place, est `FeedFooter`. */
export function SeeAllRow({ total, shown, noun, attached, onClick }: SeeAllRowProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  if (total <= shown) return null
  return <EndRow opens label={t(`seeAll.${noun}`, { count: formatNumber(total, language) })} icon={CaretRightIcon} attached={attached} onClick={onClick} />
}
