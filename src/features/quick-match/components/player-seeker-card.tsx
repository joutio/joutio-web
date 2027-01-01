import { countryFlag, countryName } from '@joutio/client/core/geo'
import { formatNumber } from '@joutio/client/core/i18n'
import { winRateOf, type SeekerCard as PlayerCard } from '@joutio/client/game'
import { titleLabel, type TopicItem } from '@joutio/client/topics'
import { useLanguageStore } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { tierOf } from '@/shared/tier'
import { SeekerCard } from '@/ui'

export type PlayerSeekerCardProps = {
  seeker: PlayerCard
  /** `null` : au hasard. */
  topic: TopicItem | null
  /** Temps restant d'une recherche ; `null` pour une partie rapide. */
  secondsLeft?: number | null
  total?: number
}

/** La carte d'un joueur qui attend un adversaire, ou la sienne. */
export function PlayerSeekerCard({ seeker, topic, secondsLeft, total }: PlayerSeekerCardProps) {
  const language = useLanguageStore((state) => state.language)
  const { player, rating, country } = seeker.player
  const src = usePlayerAvatar(player)
  const winRate = winRateOf(seeker)
  const card = {
    name: player.pseudonym,
    src,
    tier: tierOf(rating ?? 0),
    rating: rating ?? 0,
    country: country ? `${countryFlag(country)} ${countryName(country, language)}` : undefined,
    title: seeker.title ? titleLabel(seeker.title, language) : undefined,
    wins: winRate === null ? '–' : new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0 }).format(winRate),
    games: formatNumber(seeker.duels, language),
    stake: seeker.ratingToWin,
    seconds: secondsLeft ?? undefined,
    total,
  }
  return topic ? (
    <SeekerCard
      {...card}
      topic={topic.name}
      category={topic.category}
      banner={topic.bannerUrl ?? undefined}
      pictogram={topic.pictogramUrl ?? undefined}
      official={topic.official}
    />
  ) : (
    <SeekerCard {...card} />
  )
}
