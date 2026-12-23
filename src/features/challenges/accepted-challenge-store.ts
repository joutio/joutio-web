import { create } from 'zustand'

/**
 * Le défi accepté que le joueur suit jusqu'à son salon (`AcceptedChallengeRuntime`) : accepté depuis Défis ou une
 * proposition de revanche, ou revanche qu'il a lancée et que l'adversaire accepte.
 */
interface AcceptedChallengeState {
  /** Le défi que le joueur vient d'accepter, suivi jusqu'à son salon ; `null` : rien à suivre. */
  challengeId: string | null
  follow: (challengeId: string) => void
  clear: () => void
}

export const useAcceptedChallengeStore = create<AcceptedChallengeState>((set) => ({
  challengeId: null,
  follow: (challengeId) => set({ challengeId }),
  clear: () => set({ challengeId: null }),
}))
