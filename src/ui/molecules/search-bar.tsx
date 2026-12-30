import { useRef, type FocusEvent, type RefObject } from 'react'
import { SlidersHorizontalIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { BarBackButton, BarButton } from '../atoms/bar-button'
import { SearchField } from './search-field'

export type SearchFilter = { label: string; /** Nombre de filtres actifs. */ badge?: number; onClick: () => void }

export type SearchBarProps = {
  open: boolean
  value: string
  onChange: (value: string) => void
  /** Flèche et Échap : l'appelant vide la recherche et referme la barre. `keyboard` : le focus revient à la loupe. */
  onClose: (keyboard: boolean) => void
  /** Nom de la flèche ; sur une page de recherche, le retour. */
  closeLabel?: string
  /** Le champ prend ou perd le focus ; les boutons de la barre ne le lui retirent pas. */
  onFocusChange?: (focused: boolean) => void
  /** Filtres, à droite du champ. */
  filter?: SearchFilter
  placeholder?: string
  /** Nom accessible du champ. */
  label?: string
  inputRef?: RefObject<HTMLInputElement | null>
}

/**
 * Recherche posée sur toute la barre du haut (`navigation.md` § Recherche dans la barre) : flèche de retour, champ et Filtres. Fermée,
 * elle reste dans le DOM, inerte : le champ prend ainsi le focus dans le toucher même, sans quoi iOS n'ouvre pas le clavier.
 * L'appelant pose `--jo-search-start` et `--jo-search-end`, la place de la loupe d'où le champ s'étend.
 */
export function SearchBar({ open, value, onChange, onClose, closeLabel, onFocusChange, filter, placeholder, label, inputRef }: SearchBarProps) {
  const t = useT()
  /** Clavier rangé par Entrée ou par Filtres : ce n'est pas quitter la recherche. */
  const kept = useRef(false)
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (kept.current) return
    // Fenêtre quittée : le champ reste l'élément actif et retrouvera le focus.
    if (event.currentTarget.contains(event.relatedTarget) || event.target === document.activeElement) return
    onFocusChange?.(false)
  }
  return (
    <div
      role="search"
      className="jo-search-bar"
      data-open={open || undefined}
      data-filter={filter ? true : undefined}
      inert={!open}
      onFocus={() => {
        kept.current = false
        onFocusChange?.(true)
      }}
      onBlur={onBlur}
      // Le champ garde le focus quand on touche la flèche ou la croix : sinon la barre se referme avant le clic.
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        onClose(true)
      }}
    >
      <BarBackButton label={closeLabel ?? t('ds.closeSearch')} onClick={(event) => onClose(event.detail === 0)} />
      <SearchField
        value={value}
        onChange={onChange}
        onSubmit={() => {
          kept.current = true
        }}
        placeholder={placeholder}
        label={label}
        inputRef={inputRef}
        className="jo-search-bar-field"
      />
      {filter && (
        <BarButton
          icon={SlidersHorizontalIcon}
          label={filter.label}
          badge={filter.badge}
          onClick={(event) => {
            kept.current = true
            // Au toucher, le clavier se range avant la feuille, et ne revient pas à sa fermeture.
            if (event.detail !== 0) inputRef?.current?.blur()
            filter.onClick()
          }}
        />
      )}
    </div>
  )
}
