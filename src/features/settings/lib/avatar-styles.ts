import { badgeNameOf, type AvatarStyle, type MicahRewardItem, type PlayerAvatar, type PlayerLocker } from '@joutio/client/player'
import { formatNumber } from '@/features/topic'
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

/** Un style dans l'éditeur ou sur une carte de récompense : son état, sa règle et, verrouillé, son avancement. */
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
 * La carte Micah (`MicahRewardItem`) : débloquée par le badge d'assiduité, ou accessible par Premium. `usable` : le
 * joueur peut porter Micah ; `active` : il le porte (ou l'a choisi dans l'éditeur).
 */
export function micahEntry(micah: MicahRewardItem, { usable, active }: { usable: boolean; active: boolean }, t: Translator, language: string): AvatarStyleEntry {
  const title = 'Micah'
  const rule = t('avatar.ruleMicah', { badge: badgeNameOf(micah, t), count: formatNumber(micah.target, language) })
  if (usable) {
    const when = micah.unlocked
      ? micah.earnedAt
        ? ` ${t('avatar.unlockedOn', { date: new Date(micah.earnedAt).toLocaleDateString(language, { day: 'numeric', month: 'short' }) })}`
        : ''
      : ` ${t('avatar.rulePremium')}`
    return { style: 'MICAH', title, state: active ? 'active' : 'unlocked', usable, rule: `${rule}${when}` }
  }
  const done = Math.min(micah.progress, micah.target)
  return {
    style: 'MICAH',
    title,
    state: 'locked',
    usable,
    rule,
    progress: Math.round((done / Math.max(1, micah.target)) * 100),
    progressLabel: t('streak.progress', { done, target: micah.target }),
  }
}

/**
 * Chaque style pour le joueur, selon le casier (accès jugés par player) : choisi, débloqué, verrouillé ou Premium.
 * `chosen` : le style choisi dans l'éditeur.
 */
export function avatarStylesOf(locker: PlayerLocker, micah: MicahRewardItem, chosen: AvatarStyle, t: Translator, language: string): AvatarStyleEntry[] {
  return AVATAR_STYLES.map(({ style, title }) => {
    const access = locker.styles.find((item) => item.style === style)?.state ?? 'PREMIUM_LOCKED'
    const usable = access === 'AVAILABLE'
    const active = usable && style === chosen
    if (style === 'MICAH') return micahEntry(micah, { usable, active }, t, language)
    const state: RewardState = active ? 'active' : usable ? 'unlocked' : access === 'REWARD_LOCKED' ? 'locked' : 'premium'
    return { style, title, state, usable, rule: style === 'BASE' ? t('avatar.ruleFree') : t('avatar.rulePremium') }
  })
}
