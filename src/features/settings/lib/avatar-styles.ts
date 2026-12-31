import { acquisitionDay, cosmeticOf, type AvatarScreen, type AvatarStyle, type PlayerAvatar } from '@joutio/client/player'
import type { Translator } from '@/lib/i18n'
import { defaultOptionsFor, isAvatarStyleLoaded, type AvatarStyleId } from '@/shared/avatar/styles'
import type { RewardState } from '@/ui'

/** Styles d'avatar, dans l'ordre du lab (`REWARD_STYLES`). */
export const AVATAR_STYLES: readonly { style: AvatarStyle; title: string }[] = [
  { style: 'BASE', title: 'Avatar de base' },
  { style: 'MICAH', title: 'Micah' },
  { style: 'LORELEI', title: 'Lorelei' },
  { style: 'NOTIONISTS', title: 'Notionists' },
]

/** L'avatar nu : les initiales, sans aucun réglage (2026-11-12). */
export const BASE_AVATAR: PlayerAvatar = { style: 'BASE', traits: {} }

/** Un style dans l'éditeur : son état, sa règle et, verrouillé, son avancement. */
export type AvatarStyleEntry = {
  style: AvatarStyle
  title: string
  state: RewardState
  rule: string
  /** Le joueur peut le choisir. */
  usable: boolean
  progress?: number
  progressLabel?: string
}

/**
 * L'avatar dans un autre style, comme le mobile. Le style courant garde ses attributs tels quels (le tirage DiceBear en
 * dépend) ; un autre style part de ses réglages de référence, le fond conservé. Tant que le style charge, ses réglages
 * de référence sont inconnus : seul le fond est gardé, le rendu suivant (style chargé) les applique.
 */
export function withStyle(avatar: PlayerAvatar | null, style: AvatarStyle): PlayerAvatar {
  const current = avatar ?? BASE_AVATAR
  if (current.style === style) return current
  if (style === 'BASE') return BASE_AVATAR
  const id = style.toLowerCase() as AvatarStyleId
  const background = current.traits.backgroundColor
  const { style: _style, ...defaults } = isAvatarStyleLoaded(id) ? defaultOptionsFor(id) : {}
  const traits = Object.fromEntries(Object.entries(defaults).filter((entry): entry is [string, string] => entry[1] !== undefined))
  return { style, traits: background ? { ...traits, backgroundColor: background } : traits }
}

/**
 * Chaque style pour le joueur, selon son équipement (accès jugés par le serveur) : choisi, débloqué, verrouillé ou Premium. La règle et
 * l'avancement d'un style qui se gagne sont ceux de son article du Coffre. `chosen` : le style choisi dans l'éditeur.
 */
export function avatarStylesOf({ loadout, cosmetics }: AvatarScreen, chosen: AvatarStyle, t: Translator, language: string): AvatarStyleEntry[] {
  const earnable = cosmetics.map((cosmetic) => cosmeticOf(cosmetic, t, language))
  return AVATAR_STYLES.map(({ style, title }) => {
    const access = loadout.styles.find((item) => item.style === style)?.state ?? 'PREMIUM_LOCKED'
    const usable = access === 'AVAILABLE'
    const state: RewardState = usable ? (style === chosen ? 'active' : 'unlocked') : access === 'REWARD_LOCKED' ? 'locked' : 'premium'
    const entry = { style, title, state, usable }
    const article = earnable.find(({ avatarStyle }) => avatarStyle === style)
    if (article?.acquiredAt) return { ...entry, rule: t('collection.earnedOn', { date: acquisitionDay(article.acquiredAt, language) }) }
    if (article?.badge && !usable) return { ...entry, rule: [article.badge.criterion, article.premiumNote].filter(Boolean).join(' '), progress: article.badge.progress, progressLabel: article.badge.count }
    return { ...entry, rule: style === 'BASE' ? t('avatar.ruleFree') : t('avatar.rulePremium') }
  })
}
