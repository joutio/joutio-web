import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/shared/routes'

/**
 * Mon avatar, ouvert par-dessus Éditer le profil : Valider y rend son choix, et c'est cette page qui l'enregistre.
 * `tab` : la partie à montrer (`glasses`), si l'avatar en cours l'a ; sinon, Style.
 */
export function useOpenAvatarEditor() {
  const navigate = useNavigate()
  return async (tab?: string) => {
    await navigate(ROUTES.editProfile)
    await navigate({ pathname: ROUTES.avatar, search: tab && `?tab=${tab}` })
  }
}
