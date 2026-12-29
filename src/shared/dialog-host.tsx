import { createPortal } from 'react-dom'
import { Dialog, useTopSheetLayer } from '@/ui'
import { useDialogStore } from './dialog'

/**
 * Dialogue global (`showDialog`). Feuille ouverte : il se rend dans le calque de la feuille du dessus, seul endroit qui
 * reçoit encore pointeur et focus sous la modale Vaul (2026-11-16) ; sinon dans l'écran.
 */
export function DialogHost() {
  const current = useDialogStore((state) => state.current)
  const close = useDialogStore((state) => state.close)
  const layer = useTopSheetLayer()
  if (!current) return null
  const { key, ...request } = current
  // Ce dialogue-là seulement : son action peut en avoir ouvert un autre.
  const dismiss = () => {
    if (useDialogStore.getState().current === current) close()
  }
  // Un dialogue par demande : un second, ouvert par l'action du premier, repart sans attente en cours.
  const dialog = (
    <Dialog
      key={key}
      {...request}
      open
      onClose={dismiss}
      actions={current.actions.map((action) => ({
        ...action,
        onClick: () => {
          const result = action.onClick?.()
          if (!(result instanceof Promise)) dismiss()
          return result
        },
      }))}
    />
  )
  return layer ? createPortal(dialog, layer) : dialog
}
