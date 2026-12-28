import { hasNewTopicContent, useNewTopic } from '@joutio/client/workshop'
import { WarningIcon } from '@phosphor-icons/react'
import { useEffect } from 'react'
import { Outlet, useBeforeUnload, useBlocker } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'

/** Les écrans d'un sujet pas encore enregistré : les quitter après une saisie demande confirmation. */
export function NewTopicLayout() {
  const t = useT()
  // Lu au moment de partir : l'enregistrement vide la saisie juste avant de naviguer.
  const blocker = useBlocker(({ nextLocation }) => hasNewTopicContent(useNewTopic.getState()) && !nextLocation.pathname.startsWith(ROUTES.newTopic))
  useBeforeUnload((event) => {
    if (hasNewTopicContent(useNewTopic.getState())) event.preventDefault()
  })
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    showDialog({
      icon: WarningIcon,
      title: t('workshop.discardTitle'),
      message: t('workshop.discardText'),
      actions: [
        {
          label: t('workshop.discard'),
          variant: 'tinted',
          tone: 'destructive',
          onClick: () => {
            useNewTopic.getState().reset()
            blocker.proceed()
          },
        },
        { label: t('workshop.keepEditing'), variant: 'plain', tone: 'neutral', onClick: () => blocker.reset() },
      ],
    })
  }, [blocker, t])
  return <Outlet />
}
