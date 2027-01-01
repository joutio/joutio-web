import { countryFlag, countryName } from '@joutio/client/core/geo'
import { type DuelPlayerCard, type DuelScreen, type DuelSides } from '@joutio/client/game'
import { titleLabel } from '@joutio/client/topics'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { botTier, tierOf } from '@/shared/tier'

/** Siège d'un joueur de l'arène : avatar, palier de son Elo (celui du bot d'après sa difficulté), Premium. */
function useSeat(card: DuelPlayerCard | null | undefined) {
  const src = usePlayerAvatar(card?.player)
  return { src, premium: card?.player.premium ?? false, tier: card?.rating == null ? undefined : tierOf(card.rating) }
}

/** Ce que l'arène et `VersusIntro` montrent des deux joueurs et du sujet. */
export function useDuelFaces(duel: DuelSides | null) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const mySeat = useSeat(duel?.me)
  const opponentCardSeat = useSeat(duel?.opponent)
  const opponentSeat = duel?.botDifficulty ? { ...opponentCardSeat, tier: botTier(duel.botDifficulty) } : opponentCardSeat
  const bot = duel?.botDifficulty != null
  const topic = duel?.topic.name ?? ''
  const category = duel?.topic.category ?? 'GENERAL'
  const pictogram = duel?.topic.pictogramUrl ?? undefined
  const official = duel?.topic.official ?? false
  const myName = duel?.me.player.pseudonym ?? ''
  const opponentName = bot ? t('duel.bot') : (duel?.opponent?.player.pseudonym ?? t('topic.opponent'))
  const titleOf = (title: DuelScreen['myTitle'] | undefined) => (title ? { tier: title.tier, text: titleLabel({ tier: title.tier, topicName: title.topic?.name, custom: title.title }, language) } : undefined)
  const countryLabel = (code?: string | null) => (code ? `${countryFlag(code)} ${countryName(code, language)}` : undefined)
  const versus = {
    me: { name: myName, ...mySeat, title: titleOf(duel?.myTitle), rating: duel?.me.rating ?? undefined, country: countryLabel(duel?.me.country) },
    opponent: {
      name: opponentName,
      ...opponentSeat,
      title: titleOf(duel?.opponentTitle),
      rating: duel?.opponent?.rating ?? undefined,
      country: countryLabel(duel?.opponent?.country),
      detail: bot ? t('duel.training') : undefined,
    },
  }
  return { mySeat, opponentSeat, bot, topic, category, pictogram, official, myName, opponentName, versus }
}
