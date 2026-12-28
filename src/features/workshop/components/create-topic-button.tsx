import { draftRefusalOf, useNewTopic, useWorkshopScreen } from '@joutio/client/workshop'
import { PlusIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { FloatingButton } from '@/ui'
import { announceRefusal } from '../hooks/use-workshop'

/** Bouton flottant de l'onglet Création, une fois Mes sujets lu : ouvre un sujet vide, enregistré plus tard. */
export function CreateTopicButton() {
  const t = useT()
  const navigate = useNavigate()
  const workshop = useWorkshopScreen()
  const reset = useNewTopic((state) => state.reset)
  const quota = workshop.data?.pages[0]?.quota
  if (!quota) return null
  return (
    <FloatingButton
      icon={PlusIcon}
      onClick={() => {
        // Le plafond de brouillons se juge ici, avant toute saisie.
        const refusal = draftRefusalOf(quota)
        if (refusal) return announceRefusal(refusal, t('workshop.createError'))
        reset()
        void navigate(ROUTES.newTopic)
      }}
    >
      {t('workshop.create')}
    </FloatingButton>
  )
}
