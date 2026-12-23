import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { selectUserId, useSessionStore } from '@/lib/session'
import { ROUTES } from '@/shared/routes'

/**
 * Ouvrir un joueur affiché (`design/specs/components/primitives.md` § Identité d'un joueur) : sa fiche, ou le Profil
 * pour soi, à passer en `onOpen` / `onClick`. Les écrans immersifs (duel, salon, matchmaking) ne l'utilisent pas. Le
 * badge Premium suit le champ `premium` de la `PlayerCard` servie par l'écran.
 */
export function usePlayerIdentity() {
  const navigate = useNavigate()
  const myId = useSessionStore(selectUserId)

  const open = useCallback(
    (playerId: string | null | undefined): (() => void) | undefined => {
      if (!playerId) return undefined
      return () => void navigate(playerId === myId ? ROUTES.me : ROUTES.player(playerId))
    },
    [myId, navigate],
  )

  return { open, myId }
}
