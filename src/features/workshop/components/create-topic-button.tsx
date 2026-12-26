import { useCreateTopic, useWorkshopScreen } from '@joutio/client/workshop'
import { PlusIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { FloatingButton } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'

/** Bouton flottant de l'onglet Création, une fois Mes sujets lu : crée un brouillon vide et l'ouvre sur Mon sujet. */
export function CreateTopicButton() {
  const t = useT()
  const navigate = useNavigate()
  const workshop = useWorkshopScreen()
  const createTopic = useCreateTopic()
  const create = useWorkshopCommand({ error: 'workshop.createError' })
  if (!workshop.data) return null
  const submit = () => {
    let topicId = ''
    void create.leave(
      async () => {
        topicId = (await createTopic.mutateAsync({})).topicId
      },
      () => void navigate(ROUTES.myTopic(topicId)),
    )
  }
  return (
    <FloatingButton icon={PlusIcon} loading={create.pending} onClick={submit}>
      {t('workshop.create')}
    </FloatingButton>
  )
}
