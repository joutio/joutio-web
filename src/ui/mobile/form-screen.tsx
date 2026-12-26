import type { ReactNode } from 'react'
import { FormTabs, type FormTabsProps } from './form-tabs'
import { MorphingHeader } from './morphing-header'
import { Screen } from './screen'

export type FormScreenProps<T extends string = string> = {
  title: string
  /** Contexte (sujet, joueur, question) sous le titre. */
  subtitle?: string
  /** Nom de la page précédente : nom accessible du retour. */
  back: string
  onBack: () => void
  /** Action d'envoi, en bas de l'écran. */
  footer: ReactNode
  /** Feuilles de choix et dialogues. */
  overlay?: ReactNode
  /** Onglets de saisie (langues) : remplacent `children`. */
  tabs?: FormTabsProps<T>
  /** Les enfants occupent l’écran et gèrent leur mise en page (bannière pleine largeur, onglets à pastilles). */
  fill?: boolean
  /** Rien ne défile d'un bloc (éditeur d'avatar) : le titre reste dans la barre. */
  compact?: boolean
  children?: ReactNode
}

/**
 * Écran de formulaire (`formulaires.md` § FormScreen) : tout ce qui se saisit ou s'envoie a son écran, jamais une feuille.
 * `MobileTopBar` à chevron, champs qui défilent, envoi collé en bas, sans barre d'onglets.
 */
export function FormScreen<T extends string>({ title, subtitle, back, onBack, footer, overlay, tabs, fill = false, compact = false, children }: FormScreenProps<T>) {
  return (
    <Screen
      header={<MorphingHeader back={back} title={title} subtitle={subtitle} onBack={onBack} compact={compact} />}
      bottomBar={<div className="grid gap-2 px-4 py-2">{footer}</div>}
      overlay={overlay}
    >
      {tabs ? <FormTabs {...tabs} /> : fill ? children : <div className="grid gap-4 px-4 pt-2 pb-8">{children}</div>}
    </Screen>
  )
}
