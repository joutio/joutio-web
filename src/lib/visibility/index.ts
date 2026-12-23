import { focusManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

// Le premier plan de l'onglet, source unique : TanStack Query relit les écrans au retour (son `focusManager` suit
// `visibilitychange`) et `@joutio/client` en déduit la visibilité de chaque écran.
const subscribeFocus = (listener: () => void) => focusManager.subscribe(listener)
const isAppFocused = () => focusManager.isFocused()

/** L'onglet est au premier plan (`useAppVisible` de `JoutioClientProvider`). */
export function useAppVisible(): boolean {
  return useSyncExternalStore(subscribeFocus, isAppFocused)
}

/**
 * Un écran de route est visible quand l'onglet est au premier plan (`useScreenVisible` de `JoutioClientProvider`) :
 * sur le web, seule la route affichée est montée.
 */
export const useScreenVisible = useAppVisible
