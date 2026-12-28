import { useRoomDuel } from '@joutio/client/game'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { selectUserId, useSessionStore } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { VersusIntro } from '@/ui'
import { useDuelFaces } from '../hooks/use-versus-players'
import { useVersusTransition } from '../lib/versus-transition'

/**
 * Après un appariement ou un lancement contre le robot : le face-à-face se ferme sur l'écran en cours, sans montrer le
 * salon. Il attend la partie et reste jusqu'à l'annonce de la manche 1 ; adversaire absent ou préparation en
 * échec, il se rouvre sur l'écran qui le dit.
 */
export function RoomTransition({ roomId, replace, duration }: { roomId: string; replace: boolean; duration: number }) {
  const navigate = useNavigate()
  const clear = useVersusTransition((state) => state.clear)
  const markPlayed = useVersusTransition((state) => state.markPlayed)
  const playerId = useSessionStore(selectUserId) ?? ''
  const [covered, setCovered] = useState(false)
  // Rien ne se prépare pendant la fermeture des volets : le salon attend le joueur une fois le « VS » visible.
  const { destination, ready, progress, faces } = useRoomDuel(roomId, playerId, { enter: covered })
  const { versus } = useDuelFaces(faces)

  useEffect(() => {
    if (!covered || !destination) return
    if (destination.gameId) {
      markPlayed(destination.gameId)
      void navigate(ROUTES.game(destination.gameId), { replace })
    } else {
      void navigate(ROUTES.abortedDuel(roomId), { replace })
    }
  }, [covered, destination, roomId, replace, navigate, markPlayed])

  // Retour du navigateur pendant la transition : la partie ne s'ouvre pas de force.
  useEffect(() => {
    window.addEventListener('popstate', clear)
    return () => window.removeEventListener('popstate', clear)
  }, [clear])

  return (
    <div className="absolute inset-0 z-30">
      <VersusIntro
          {...versus}
          animated
          // La partie existe : l'annonce de la manche 1 recouvrira la scène. Sinon elle se rouvre sur ce qui l'explique.
          stays={Boolean(destination?.gameId)}
          duration={duration}
          ready={ready}
          progress={progress}
          onCovered={() => setCovered(true)}
          onComplete={clear}
        />
    </div>
  )
}
