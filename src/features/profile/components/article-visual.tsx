import { useSessionScreen } from '@joutio/client/account'
import type { CosmeticSummary } from '@joutio/client/player'
import { withStyle } from '@/features/settings'
import { avatarOptionsOf, useAvatar } from '@/shared/avatar'
import { Avatar, Emote } from '@/ui'

/** Un article du Coffre : pour un style, mon avatar dans ce style ; une emote, son pictogramme. */
export function ArticleVisual({ article, large = false }: { article: CosmeticSummary; large?: boolean }) {
  const player = useSessionScreen().data?.player ?? null
  const image = useAvatar(article.avatarStyle ? avatarOptionsOf(withStyle(player?.avatar ?? null, article.avatarStyle)) : null, player?.playerId ?? '')
  if (article.emote)
    return (
      <span className={`grid place-items-center ${large ? 'size-22' : 'size-10'}`}>
        <Emote code={article.emote} size={large ? 72 : 32} />
      </span>
    )
  return <Avatar name={article.title} src={image} size={large ? 'xxl' : 'md'} decorative />
}
