import type { ContentNoticeItem } from '@joutio/client/moderation'
import { LinkSimpleIcon } from '@phosphor-icons/react'
import { TopicVisual } from '@/ui'

/** Le visuel du sujet visé, sinon un lien. */
export function NoticeVisual({ topic }: Pick<ContentNoticeItem, 'topic'>) {
  if (topic) return <TopicVisual category={topic.category} pictogram={topic.pictogramUrl ?? undefined} image={topic.bannerUrl ?? undefined} />
  return (
    <span className="grid size-11 place-items-center rounded-jo-md bg-jo-raised text-jo-muted">
      <LinkSimpleIcon size={20} />
    </span>
  )
}
