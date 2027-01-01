import { contentOfPages } from '@joutio/client/core'
import {
  useAcceptChallenge,
  useCancelChallenge,
  useChallengesScreen,
  useDeclineChallenge,
  useRemindChallenge,
  type ChallengeItem,
  type ChallengeSort,
} from '@joutio/client/game'
import { useEffect, useState } from 'react'
import { readServerNow } from '@/lib/realtime'

/** Délai avant la prochaine relance d'un défi envoyé (`remindableAt` du serveur), 0 si elle est possible. */
export const remindDelay = (challenge: ChallengeItem, now: number) => (challenge.remindableAt ? Math.max(0, Date.parse(challenge.remindableAt) - now) : 0)

/** Re-rend l'écran toutes les 15 s tant que `active` : le décompte de la relance avance sans relire le serveur. */
function useTicking(active: boolean) {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setTick((tick) => tick + 1), 15_000)
    return () => window.clearInterval(timer)
  }, [active])
}

export type ChallengeActions = {
  accept: ReturnType<typeof useAcceptChallenge>
  decline: ReturnType<typeof useDeclineChallenge>
  cancel: ReturnType<typeof useCancelChallenge>
  remind: ReturnType<typeof useRemindChallenge>
}

/** Les défis et les salons du joueur, et ce qu'il en fait ; l'écran vient du serveur, relu sur ses signaux. */
export function useChallengeList(reading: { sort?: ChallengeSort; size?: number } = {}) {
  const screen = useChallengesScreen(reading)
  const actions: ChallengeActions = { accept: useAcceptChallenge(), decline: useDeclineChallenge(), cancel: useCancelChallenge(), remind: useRemindChallenge() }
  const first = screen.data?.pages[0]
  const sent = first?.sent ?? []
  const now = readServerNow()
  useTicking(sent.some((challenge) => remindDelay(challenge, now) > 0))
  return {
    screen,
    actions,
    now,
    counts: first?.counts,
    received: contentOfPages(screen.data?.pages, (page) => page.received),
    sent,
    challengeRooms: first?.challengeRooms ?? [],
    sharedRooms: first?.sharedRooms ?? [],
  }
}

export type ChallengeList = ReturnType<typeof useChallengeList>
