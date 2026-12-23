import { create } from 'zustand'

/** Étapes de la connexion, sans session. */
export type OnboardingStep = 'login' | 'code'

/** Brouillon du parcours d'entrée, en mémoire : étape et e-mail saisi. */
interface OnboardingState {
  step: OnboardingStep
  email: string
  go: (step: OnboardingStep) => void
  setEmail: (email: string) => void
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  step: 'login',
  email: '',
  go: (step) => set({ step }),
  setEmail: (email) => set({ email }),
}))
