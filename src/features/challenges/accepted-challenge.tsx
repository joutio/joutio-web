import { useAcceptedChallenge } from '@joutio/client/game'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/shared/routes'
import { useAcceptedChallengeStore } from './accepted-challenge-store'

/**
 * Un défi accepté (écran Défis ou revanche) attend son salon (`defis.md` § Accepter) : il s'ouvre dès `ROOM_OPENED`,
 * à la place d'un duel ou d'un résultat (une revanche ne ramène pas à l'ancienne partie).
 */
export function AcceptedChallengeRuntime() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const challengeId = useAcceptedChallengeStore((state) => state.challengeId)
  const clear = useAcceptedChallengeStore((state) => state.clear)
  const challenge = useAcceptedChallenge(challengeId)
  const status = challenge?.status
  const roomId = challenge?.roomId

  useEffect(() => {
    if (status === 'ROOM_OPENED' && roomId) {
      clear()
      void navigate(ROUTES.room(roomId), { replace: pathname.startsWith('/games/') })
    }
  }, [status, roomId, pathname, clear, navigate])
  return null
}
