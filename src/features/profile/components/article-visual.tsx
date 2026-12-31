import { useSessionScreen } from '@joutio/client/account'
import type { ArticleSummary } from '@joutio/client/player'
import { withStyle } from '@/features/settings'
import { avatarOptionsOf, useAvatar } from '@/shared/avatar'
import { Avatar } from '@/ui'

/** Un article du Coffre : pour un style, mon avatar dans ce style. */
export function ArticleVisual({ article, large = false }: { article: ArticleSummary; large?: boolean }) {
  const player = useSessionScreen().data?.player ?? null
  const image = useAvatar(article.avatarStyle ? avatarOptionsOf(withStyle(player?.avatar ?? null, article.avatarStyle)) : null, player?.playerId ?? '')
  return <Avatar name={article.title} src={image} size={large ? 'xxl' : 'md'} decorative />
}
