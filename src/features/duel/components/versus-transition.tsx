import { useRoomDuel, VS_DURATION_MS } from '@joutio/client/game'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useServerClock } from '@/lib/realtime'
import { selectUserId, useSessionStore } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { VersusIntro } from '@/ui'
import { loadImage } from '../hooks/use-game'
import { useDuelFaces } from '../hooks/use-versus-players'
import { useVersusTransition } from '../lib/versus-transition'

export function VersusTransitionHost() {
  const launched = useVersusTransition((state) => state.launched)
  return launched && <Transition key={launched.roomId} {...launched} />
}

/**
 * Le face-à-face se ferme sur l'écran en cours, sans montrer le salon. Il reste jusqu'au départ, puis ses volets s'ouvrent
 * sur l'annonce de la manche 1 ; partie annulée, adversaire absent ou préparation en échec, il se rouvre sur l'écran qui le dit.
 */
function Transition({ roomId, replace }: { roomId: string; replace: boolean }) {
  const navigate = useNavigate()
  const clear = useVersusTransition((state) => state.clear)
  const markPlayed = useVersusTransition((state) => state.markPlayed)
  const playerId = useSessionStore(selectUserId) ?? ''
  useServerClock()
  const released = useVersusTransition((state) => state.released)
  const [covered, setCovered] = useState(false)
  const [inPlace, setInPlace] = useState(false)
  // Rien ne se prépare pendant la fermeture des volets : le salon attend le joueur une fois le « VS » visible.
  const { destination, progress, faces } = useRoomDuel(roomId, playerId, { enter: covered, inPlace, loadImage })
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
        // La partie aura lieu : la scène tient jusqu'au départ. Sinon elle se rouvre sur ce qui l'explique.
        stays={Boolean(destination?.gameId) && released !== destination?.gameId}
        duration={VS_DURATION_MS}
        ready={destination !== null}
        progress={progress}
        onCovered={() => setCovered(true)}
        onHeld={() => setInPlace(true)}
        onComplete={clear}
      />
    </div>
  )
}
