import type { BotDifficulty, DuelPlayerCard } from '@joutio/client/game'
import { tokens, type TierCode } from '@/ui'

/** Palier d'un Elo : le plus haut dont le seuil `minElo` est atteint (tokens `tier`). Affichage seulement. */
export function tierOf(rating: number): TierCode {
  const tiers = Object.entries(tokens.tier) as [TierCode, { minElo: number }][]
  return tiers.reduce<TierCode>((best, [code, tier]) => (rating >= tier.minElo && tier.minElo >= tokens.tier[best].minElo ? code : best), 'FER')
}

/** Cadre du robot, qui n'a pas d'Elo : le palier de sa difficulté. Affichage seulement. */
const BOT_TIERS: Record<BotDifficulty, TierCode> = { EASY: 'FER', NORMAL: 'OR', HARD: 'DIAMANT' }

export const botTier = (difficulty: BotDifficulty): TierCode => BOT_TIERS[difficulty]

/** Cadre d'un joueur : aucun avant son premier duel classé, ni pour un invité, qui n'a pas de rang. */
export const playerTier = ({ player, rating }: DuelPlayerCard): TierCode | undefined => (player.guest || rating === null ? undefined : tierOf(rating))
