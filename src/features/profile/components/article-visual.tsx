import { useSessionScreen } from '@joutio/client/account'
import type { CosmeticLook } from '@joutio/client/player'
import { avatarOptionsOf, useAvatar, withStyle, withTrait } from '@/shared/avatar'
import { Avatar, Emote } from '@/ui'

/** `md` dans une ligne, `xxl` dans la feuille, `hero` une fois gagné. */
const EMOTE_SIZES = { md: { box: 'size-10', icon: 32 }, xxl: { box: 'size-22', icon: 72 }, hero: { box: 'size-44', icon: 144 } } as const

/** Un article du Coffre : pour un style ou un trait, mon avatar qui le porte ; une emote, son pictogramme. */
export function ArticleVisual({ article, size = 'md' }: { article: CosmeticLook; size?: keyof typeof EMOTE_SIZES }) {
  const player = useSessionScreen().data?.player ?? null
  const worn = player?.avatar ?? null
  const shown = article.avatarTrait ? withTrait(worn, article.avatarTrait) : article.avatarStyle ? withStyle(worn, article.avatarStyle) : null
  const image = useAvatar(avatarOptionsOf(shown), player?.playerId ?? '')
  if (article.emote)
    return (
      <span className={`grid place-items-center ${EMOTE_SIZES[size].box}`}>
        <Emote code={article.emote} size={EMOTE_SIZES[size].icon} />
      </span>
    )
  return <Avatar name={article.title} src={image} size={size} decorative />
}
