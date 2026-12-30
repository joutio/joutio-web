import { CaretLeftIcon } from '@phosphor-icons/react'
import { IconButton, type IconButtonProps } from './icon-button'

/** Ni style, ni taille, ni classe : la barre décide seule du rendu de ses boutons. */
export type BarButtonProps = Pick<IconButtonProps, 'icon' | 'label' | 'tone' | 'badge' | 'reports' | 'loading' | 'disabled' | 'onClick' | 'ref'>

/**
 * Bouton d'une barre du haut (`navigation.md` § Boutons de la barre) : rond `raised` de 44 px, le même sur tous les écrans. Dans
 * `ParallaxScreen`, son fond part du voile de l'image et devient `raised` quand la barre se replie. Seul bouton admis dans
 * `actions` et `header` (`npm run typecheck` le vérifie).
 */
export function BarButton(props: BarButtonProps) {
  return <IconButton {...props} variant="gray" />
}

/** Retour de la barre, chevron retourné en RTL. */
export function BarBackButton({ label, onClick }: Pick<BarButtonProps, 'label' | 'onClick'>) {
  return <IconButton icon={CaretLeftIcon} label={label} variant="gray" className="rtl:[&>svg]:rotate-180" onClick={onClick} />
}
