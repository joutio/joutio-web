import { create } from 'zustand'
import type { DialogProps } from '@/ui'

export type DialogRequest = Omit<DialogProps, 'open' | 'onClose'>

let sequence = 0

/** Dialogue global (un à la fois), rendu par `DialogHost` dans le cadre de l'app ; une action ferme le dialogue, à son retour ou à la fin de sa promesse. */
export const useDialogStore = create<{ current: (DialogRequest & { key: number }) | null; show: (dialog: DialogRequest) => void; close: () => void }>((set) => ({
  current: null,
  show: (dialog) => set({ current: { ...dialog, key: ++sequence } }),
  close: () => set({ current: null }),
}))

export const showDialog = (dialog: DialogRequest) => useDialogStore.getState().show(dialog)
