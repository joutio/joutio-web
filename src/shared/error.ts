import { errorMessageOf } from '@joutio/client/core/errors'
import { useLanguageStore } from '@/lib/i18n'
import { toast } from '@/shared/toast'

/** Erreur d'une action : le toast dit la raison (`errorMessageOf`), `title` nomme l'action quand il n'y en a pas. */
export function toastError(error: unknown, title?: string) {
  const message = errorMessageOf(error, useLanguageStore.getState().language, title)
  toast.error(message.title, message.text)
}

/** Erreur d'une lecture : la phrase de l'écran en échec. */
export const errorText = (error: unknown) => errorMessageOf(error, useLanguageStore.getState().language).text
