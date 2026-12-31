import type { AvatarStyle, AvatarTrait, PlayerAvatar, PlayerCard } from '@joutio/client/player'
import { useEffect, useState } from 'react'
import { dicebearSvg } from './render'
import { defaultOptionsFor, isAvatarStyleLoaded, loadAvatarStyle, type AvatarOptions, type AvatarStyleId } from './styles'

/**
 * Avatars des joueurs (options partagées avec le mobile et le lab, graine = `playerId`), rendus en SVG DiceBear et
 * passés à `Avatar` en data URI. Le style nu `BASE` : les initiales (`primitives.md` § Identité d'un joueur). Les
 * styles DiceBear se chargent à la demande.
 */

const CACHE_LIMIT = 600
const cache = new Map<string, string>()

const dataUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

/** L'avatar nu : les initiales, sans aucun réglage (2026-11-12). */
export const BASE_AVATAR: PlayerAvatar = { style: 'BASE', traits: {} }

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

/** L'avatar avec cette valeur d'un trait, dans le style où elle existe. */
export function withTrait(avatar: PlayerAvatar | null, { style, trait, value }: AvatarTrait): PlayerAvatar {
  const styled = withStyle(avatar, style)
  return { ...styled, traits: { ...styled.traits, [trait]: value } }
}

/** Options DiceBear d'un avatar du domaine (`{ style, traits }`) ; `null` : le style nu `BASE`, en initiales. */
export function avatarOptionsOf(avatar: PlayerAvatar | null | undefined): AvatarOptions | null {
  if (!avatar || avatar.style === 'BASE') return null
  return { ...avatar.traits, style: avatar.style.toLowerCase() as AvatarStyleId }
}

/** Data URI de l'avatar si son style est chargé ; `null` : initiales ; `undefined` tant que le style charge. */
function render(options: AvatarOptions | null, seed: string): string | null | undefined {
  if (!options) return null
  const key = `${seed}:${JSON.stringify(options)}`
  const cached = cache.get(key)
  if (cached) return cached
  if (!isAvatarStyleLoaded(options.style)) return undefined
  const uri = dataUri(dicebearSvg(options, seed))
  if (cache.size >= CACHE_LIMIT) cache.clear()
  cache.set(key, uri)
  return uri
}

/**
 * Rendu immédiat d'un avatar du domaine, pour les vignettes d'un éditeur qui a chargé ses styles d'avance ; `undefined` :
 * initiales, ou style pas encore chargé.
 */
export function avatarImage(avatar: PlayerAvatar | null | undefined, seed: string): string | undefined {
  return render(avatarOptionsOf(avatar), seed) ?? undefined
}

/** Avatar rendu d'options et d'une graine, son style chargé au besoin ; `undefined` : initiales (ou style en cours). */
export function useAvatar(options: AvatarOptions | null, seed: string): string | undefined {
  const [, setLoaded] = useState(0)
  const result = render(options, seed)
  const style = options?.style
  useEffect(() => {
    if (result !== undefined) return
    let active = true
    void loadAvatarStyle(style).then(() => active && setLoaded((count) => count + 1))
    return () => {
      active = false
    }
  }, [result, style])
  return result ?? undefined
}

/** Avatar d'un joueur affiché, de **ses** options (`PlayerCard` servie par l'écran) ; `undefined` : initiales. */
export function usePlayerAvatar(player: Pick<PlayerCard, 'playerId' | 'avatar'> | null | undefined): string | undefined {
  return useAvatar(avatarOptionsOf(player?.avatar), player?.playerId ?? '')
}

export { loadAvatarStyle } from './styles'
export { BACKGROUND_COLORS, HAIR_COLORS } from './styles/palettes'
