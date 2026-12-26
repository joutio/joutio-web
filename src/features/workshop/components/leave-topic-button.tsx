import { useLeaveTopic } from '@joutio/client/workshop'
import { SignOutIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { Button } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'

/** Quitter l'équipe (`LEAVE`), après confirmation, puis retour à Mes sujets. */
export function LeaveTopicButton({ topicId, name }: { topicId: string; name: string }) {
  const t = useT()
  const navigate = useNavigate()
  const leaveTopic = useLeaveTopic()
  const command = useWorkshopCommand({ success: 'workshop.left', error: 'workshop.leaveError' })
  const confirm = () =>
    showDialog({
      tone: 'danger',
      icon: SignOutIcon,
      title: t('workshop.leaveTitle', { name }),
      message: t('workshop.leaveText'),
      actions: [
        {
          label: t('workshop.leaveConfirm'),
          variant: 'filled',
          tone: 'destructive',
          onClick: () => command.leave(() => leaveTopic.mutateAsync({ path: { topicId } }), () => void navigate(ROUTES.myTopics, { replace: true })),
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <Button full variant="plain" tone="destructive" icon={SignOutIcon} loading={command.pending} onClick={confirm}>
      {t('workshop.leave')}
    </Button>
  )
}
