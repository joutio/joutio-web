import type { ReactNode } from 'react'
import { Segmented } from '../primitives/segmented'
import { StickyBar } from './sticky-bar'
import { TabsScrollView } from './tabs-scroll-view'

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

/**
 * Onglets de saisie (`formulaires.md` § Onglets de langue) : barre collée sous la barre du haut quand le formulaire
 * défile, pages à balayer. Toutes restent montées : la saisie est conservée d'une page à l'autre.
 */
export function FormTabs<T extends string>({ label, value, onChange, header, pages }: FormTabsProps<T>) {
  return (
    <div className="flex min-h-full flex-col">
      {header && <div className="px-4 pt-2 pb-2">{header}</div>}
      <StickyBar className="flex-none px-4 pt-1 pb-3">
        <Segmented tabs label={label} options={pages} value={value} onChange={onChange} />
      </StickyBar>
      <div className="min-h-0 flex-1">
        <TabsScrollView
          fill
          swipe
          value={value}
          onChange={onChange}
          pages={pages.map((page) => ({ value: page.value, content: <div className="grid content-start gap-4 px-4 pt-1 pb-8">{page.content}</div> }))}
        />
      </div>
    </div>
  )
}
