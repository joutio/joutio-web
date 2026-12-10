import { useUpdateEquippedTitle } from '@joutio/client/me'
import { useTitles } from '@joutio/client/profile'
import { useFollowTopic as useFollowCommand, useUnfollowTopic } from '@joutio/client/topics'
import { useT } from '@/lib/i18n'
import { selectUserId, useSessionStore } from '@/lib/session'
import { toast } from '@/shared/toast'

/** Mes titres, pour savoir lequel est porté. */
export function useMyTitles() {
  return useTitles(useSessionStore(selectUserId) ?? undefined)
}

/** Suivre (`mutate(true)`) ou ne plus suivre un sujet : optimiste dans `@joutio/client`, un refus s'annonce en toast. */
export function useFollowTopic(topicId: string) {
  const t = useT()
  const userId = useSessionStore(selectUserId) ?? ''
  const followCommand = useFollowCommand(userId)
  const unfollowCommand = useUnfollowTopic(userId)
  return {
    isPending: followCommand.isPending || unfollowCommand.isPending,
    mutate: (follow: boolean) => (follow ? followCommand : unfollowCommand).mutate({ topicId }, { onError: () => toast.error(t(follow ? 'topic.followError' : 'topic.unfollowError'), t('home.errorText')) }),
  }
}

/** Porter un titre (`topicId:TIER`) ou enlever le titre porté (`null`) : optimiste dans `@joutio/client`, refus en toast. */
export function useWearTitle() {
  const t = useT()
  const command = useUpdateEquippedTitle(useSessionStore(selectUserId) ?? '')
  return {
    isPending: command.isPending,
    mutate: (titleKey: string | null) => command.mutate({ titleKey: titleKey ?? '' }, { onError: () => toast.error(t(titleKey === null ? 'topic.removeTitleError' : 'topic.wearTitleError')) }),
  }
}
