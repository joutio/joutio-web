import { useAcceptedChallenge } from '@joutio/client/game'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useAcceptedChallengeStore } from './accepted-challenge-store'

/**
 * Un défi accepté (écran Défis ou revanche) attend son salon (`defis.md` § Accepter) : il s'ouvre dès `ROOM_OPENED`,
 * à la place d'un duel ou d'un résultat (une revanche ne ramène pas à l'ancienne partie) ; `FAILED` le dit en toast.
 */
export function AcceptedChallengeRuntime() {
  const t = useT()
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
    } else if (status === 'FAILED') {
      clear()
      toast.error(t('challenges.roomFailed'))
    }
  }, [status, roomId, pathname, clear, navigate, t])
  return null
}
