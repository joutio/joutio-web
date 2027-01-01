import { useEffect, useSyncExternalStore } from 'react'
import { create } from 'zustand'

/** Écrans affichés qui occupent le joueur : duel, salon, recherche, formulaire. */
const useBusyScreens = create<{ count: number }>(() => ({ count: 0 }))

/** L'écran occupe le joueur tant qu'il est affiché : partant, il ne peut pas être choisi. */
export function useBusyScreen() {
  useEffect(() => {
    useBusyScreens.setState(({ count }) => ({ count: count + 1 }))
    return () => useBusyScreens.setState(({ count }) => ({ count: count - 1 }))
  }, [])
}

const FIELDS = 'input, textarea, [contenteditable="true"]'
const isTyping = () => document.activeElement?.matches(FIELDS) ?? false
function watchFocus(listener: () => void) {
  document.addEventListener('focusin', listener)
  document.addEventListener('focusout', listener)
  return () => {
    document.removeEventListener('focusin', listener)
    document.removeEventListener('focusout', listener)
  }
}

/** Le joueur joue, cherche ou écrit. */
export function useBusy(): boolean {
  const typing = useSyncExternalStore(watchFocus, isTyping)
  return useBusyScreens(({ count }) => count > 0) || typing
}
