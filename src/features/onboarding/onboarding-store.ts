import { create } from 'zustand'
import type { CategoryCode } from '@/ui'

export const MAX_UNIVERSES = 3

/** Étapes sans session (connexion) puis avec session tant que `onboardingCompleted` est faux. */
export type OnboardingStep = 'login' | 'code' | 'universes' | 'first'

/** Brouillon du parcours d'entrée, en mémoire : étape, e-mail saisi, univers choisis. */
interface OnboardingState {
  step: OnboardingStep
  email: string
  universes: CategoryCode[]
  go: (step: OnboardingStep) => void
  setEmail: (email: string) => void
  setUniverses: (universes: CategoryCode[]) => void
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  step: 'login',
  email: '',
  universes: [],
  go: (step) => set({ step }),
  setEmail: (email) => set({ email }),
  setUniverses: (universes) => set({ universes: universes.slice(0, MAX_UNIVERSES) }),
}))
