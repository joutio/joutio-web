import type { PremiumOffer } from '@joutio/client/account'
import { create } from 'zustand'

/**
 * Ce qui ouvre la feuille : `offer` (Réglages, Maîtrise, avatar…), `team` (inviter une équipe) ou l'offre d'un refus
 * de plafond, qui chiffre l'accroche (`premiumOfferOf`).
 */
export type PremiumContext = 'offer' | 'team' | PremiumOffer

const WAITLIST_KEY = 'joutio.premiumWaitlist'
const readWaitlist = () => {
  try {
    return localStorage.getItem(WAITLIST_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Feuille Premium, unique pour l'app (`premium.md`). L'offre n'est pas ouverte : état Bientôt, inscription à la liste
 * d'attente mémorisée sur l'appareil (aucun endpoint, comme le mobile).
 */
export const usePremiumSheet = create<{
  open: boolean
  context: PremiumContext
  joined: boolean
  show: (context?: PremiumContext) => void
  close: () => void
  join: () => void
}>((set) => ({
  open: false,
  context: 'offer',
  joined: readWaitlist(),
  show: (context = 'offer') => set({ open: true, context }),
  close: () => set({ open: false }),
  join: () => {
    try {
      localStorage.setItem(WAITLIST_KEY, '1')
    } catch {
      // Stockage indisponible : l'inscription vaut pour la session.
    }
    set({ joined: true })
  },
}))

export const showPremium = (context?: PremiumContext) => usePremiumSheet.getState().show(context)
