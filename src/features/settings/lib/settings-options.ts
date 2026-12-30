import { formatDate } from '@joutio/client/core/i18n'
import type { Language } from '@joutio/client/core/types'
import type { MessageKey } from '@/lib/i18n'
import type { ThemePreference } from '@/lib/theme'

export const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

export const APPEARANCE: readonly { value: ThemePreference; label: MessageKey }[] = [
  { value: 'dark', label: 'settings.dark' },
  { value: 'light', label: 'settings.light' },
  { value: 'system', label: 'settings.system' },
]

/** Nom de chaque langue dans sa propre langue, comme le lab. */
export const LANGUAGES: readonly { value: Language; label: string }[] = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
]

/** « 12 mai 1994 » */
export const shortDate = (iso: string, language: Language) => formatDate(new Date(iso), language, { day: 'numeric', month: 'short', year: 'numeric' })
