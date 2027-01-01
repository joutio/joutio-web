import type { ReactNode } from 'react'
import { useBusyScreen } from '@/lib/busy'
import { Segmented } from '../atoms/segmented'
import { BottomActions } from './screen-frame'
import { Screen } from './screen'

export type FormTabsProps<T extends string> = {
  /** Nom accessible de la barre d'onglets. */
  label: string
  value: T
  onChange: (value: T) => void
  /** Commun à toutes les pages : défile au-dessus des onglets. */
  header?: ReactNode
  /** Les champs de chaque page ; tous appartiennent au même formulaire. */
  pages: readonly { value: T; label: string; content: ReactNode }[]
}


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
  /**
   * Onglets de saisie (`formulaires.md` § Onglets de langue), collés sous la barre quand le formulaire défile : ils
   * remplacent `children`. Toutes les pages restent montées, la saisie est conservée d'une page à l'autre.
   */
  tabs?: FormTabsProps<T>
  /** Les enfants occupent l’écran et gèrent leur mise en page (bannière pleine largeur, onglets à pastilles). */
  fill?: boolean
  /** Rien ne défile d'un bloc (éditeur d'avatar) : le titre reste dans la barre. */
  compact?: boolean
  children?: ReactNode
}

/**
 * Écran de formulaire (`formulaires.md` § FormScreen) : tout ce qui se saisit ou s'envoie a son écran, jamais une feuille.
 * Grand titre et retour, champs qui défilent, envoi collé en bas, sans barre d'onglets.
 */
export function FormScreen<T extends string>({ title, subtitle, back, onBack, footer, overlay, tabs, fill = false, compact = false, children }: FormScreenProps<T>) {
  useBusyScreen()
  return (
    <Screen
      title={title}
      subtitle={subtitle}
      back={back}
      onBack={onBack}
      compact={compact}
      intro={tabs && (tabs.header ? <div className="px-4 pt-2 pb-2">{tabs.header}</div> : null)}
      sticky={
        tabs && (
          <div className="px-4 pt-1 pb-3">
            <Segmented tabs label={tabs.label} options={tabs.pages} value={tabs.value} onChange={tabs.onChange} />
          </div>
        )
      }
      bottomBar={<BottomActions>{footer}</BottomActions>}
      overlay={overlay}
    >
      {tabs ? (
        tabs.pages.map((page) => (
          <div key={page.value} role="tabpanel" hidden={page.value !== tabs.value} className="grid content-start gap-4 px-4 pt-1 pb-8">
            {page.content}
          </div>
        ))
      ) : fill ? (
        children
      ) : (
        <div className="grid gap-4 px-4 pt-2 pb-8">{children}</div>
      )}
    </Screen>
  )
}
