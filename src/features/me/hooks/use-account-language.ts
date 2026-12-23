import { useSessionScreen } from '@joutio/client/account'
import { useEffect } from 'react'
import { useLanguageStore } from '@/lib/i18n'

/** La langue du compte (écran d'entrée) devient celle de l'app. À monter une fois, sous session. */
export function useAccountLanguage() {
  const language = useSessionScreen().data?.language
  const setLanguage = useLanguageStore((state) => state.setLanguage)
  useEffect(() => {
    if (language) setLanguage(language)
  }, [language, setLanguage])
}
