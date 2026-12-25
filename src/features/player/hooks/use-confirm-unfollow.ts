import { HeartIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'

/** Ne plus suivre un joueur se confirme (`fiche-joueur.md`) : le dialog se ferme au choix, « Suivi » porte l'attente. */
export function useConfirmUnfollow() {
  const t = useT()
  return (name: string, onConfirm: () => void) =>
    showDialog({
      tone: 'danger',
      icon: HeartIcon,
      title: t('topic.unfollowTitle', { name }),
      message: t('mobile.social.unfollowText'),
      actions: [
        { label: t('topic.unfollow'), tone: 'destructive', onClick: onConfirm },
        { label: t('topic.cancel'), variant: 'plain' },
      ],
    })
}
