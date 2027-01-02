import { countryFlag, countryName } from '@joutio/client/core/geo'
import { type DuelPlayerCard, type DuelScreen, type DuelSides } from '@joutio/client/game'
import { titleLabel } from '@joutio/client/topics'
import { playerName } from '@joutio/client/player'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { botTier, playerTier } from '@/shared/tier'

/** Siège d'un joueur de l'arène : avatar, Elo et son palier (celui du bot d'après sa difficulté), Premium. */
function useSeat(card: DuelPlayerCard | null | undefined) {
  const src = usePlayerAvatar(card?.player)
  return { src, premium: card?.player.premium ?? false, tier: card ? playerTier(card) : undefined, rating: card && !card.player.guest ? (card.rating ?? undefined) : undefined }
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
  const official = duel?.topic.official ?? false
  const myName = duel ? playerName(duel.me.player, t) : ''
  const opponentName = bot ? t('duel.bot') : duel?.opponent ? playerName(duel.opponent.player, t) : t('topic.opponent')
  const titleOf = (title: DuelScreen['myTitle'] | undefined) => (title ? { tier: title.tier, text: titleLabel({ tier: title.tier, topicName: title.topic?.name, custom: title.title }, language) } : undefined)
  const countryLabel = (code?: string | null) => (code ? `${countryFlag(code)} ${countryName(code, language)}` : undefined)
  const versus = {
    me: { name: myName, ...mySeat, title: titleOf(duel?.myTitle), country: countryLabel(duel?.me.country) },
    opponent: {
      name: opponentName,
      ...opponentSeat,
      title: titleOf(duel?.opponentTitle),
      country: countryLabel(duel?.opponent?.country),
      detail: bot ? t('duel.training') : undefined,
    },
  }
  return { mySeat, opponentSeat, bot, topic, category, official, myName, opponentName, versus }
}
