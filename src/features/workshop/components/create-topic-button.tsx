import { useWorkshopScreen } from '@joutio/client/workshop'
import { PlusIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { FloatingButton } from '@/ui'

/** Bouton flottant de l'onglet Création, une fois Mes sujets lu. */
export function CreateTopicButton() {
  const t = useT()
  const navigate = useNavigate()
  const workshop = useWorkshopScreen()
  if (!workshop.data) return null
  return (
    <FloatingButton icon={PlusIcon} onClick={() => void navigate(ROUTES.newTopic)}>
      {t('workshop.create')}
    </FloatingButton>
  )
}
