import { useQuickMatchHost, type QuickMatchFound } from '@joutio/client/home'
import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuickMatchStore } from '@/features/quick-match'
import { useBusy, useBusyScreen } from '@/lib/busy'
import { useT } from '@/lib/i18n'
import { FoundMatch } from './found-match'

const GESTURES = ['pointerdown', 'keydown', 'wheel'] as const

/** Chaque geste du joueur, où qu'il soit dans l'app. */
function onTouch(listener: () => void) {
  GESTURES.forEach((gesture) => window.addEventListener(gesture, listener, { capture: true, passive: true }))
  return () => GESTURES.forEach((gesture) => window.removeEventListener(gesture, listener, { capture: true }))
}

/** La partie rapide du joueur, suivie dans toute l'app : rejoint, l'adversaire s'ouvre depuis l'éclair, au-dessus de la page. */
export function QuickMatchHost() {
  const [found, setFound] = useState<QuickMatchFound | null>(null)
  const opened = useQuickMatchStore((state) => state.opened)
  const onFound = useCallback((match: QuickMatchFound) => {
    useQuickMatchStore.setState({ opened: null })
    setFound(match)
  }, [])
  useQuickMatchHost({ opened, busy: useBusy(), onTouch, onFound })
  const onDone = useCallback(() => setFound(null), [])
  return found && <Found key={found.roomId} {...found} onDone={onDone} />
}

function Found({ roomId, topic, opponent, onDone }: QuickMatchFound & { onDone: () => void }) {
  const t = useT()
  useBusyScreen()
  // Le duel, ou ce qui explique son échec, s'ouvre sous les volets fermés du face-à-face : la scène s'en va à ce moment-là.
  const { pathname } = useLocation()
  const [openedOn] = useState(pathname)
  const left = pathname !== openedOn
  useEffect(() => {
    if (left) onDone()
  }, [left, onDone])
  return (
    <div className="jo-from-bolt absolute inset-0 z-30">
      <FoundMatch
        roomId={roomId}
        topic={topic}
        opponent={opponent}
        announce={t('quickMatch.facing', { name: opponent.player.pseudonym })}
        replace={false}
        onCancelled={onDone}
      />
    </div>
  )
}
