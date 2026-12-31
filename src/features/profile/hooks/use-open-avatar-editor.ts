import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/shared/routes'

/** Mon avatar, ouvert par-dessus Éditer le profil : Valider y rend son choix, et c'est cette page qui l'enregistre. */
export function useOpenAvatarEditor() {
  const navigate = useNavigate()
  return async () => {
    await navigate(ROUTES.editProfile)
    await navigate(ROUTES.avatar)
  }
}
