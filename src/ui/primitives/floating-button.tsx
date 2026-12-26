import { Button, type ButtonProps } from './button'

export type FloatingButtonProps = Omit<ButtonProps, 'variant' | 'tone' | 'size' | 'full' | 'subtitle' | 'meta' | 'iconPlacement'>

/**
 * Action de création d'un écran : `Button` `filled` à la largeur de son contenu, posé dans le slot `floating` de
 * `Screen`, en bas à droite, à la hauteur
 * de la bottom nav même sur un écran qui n'en a pas. Même arrondi que les autres boutons, sans ombre.
 */
export function FloatingButton(props: FloatingButtonProps) {
  return <Button {...props} />
}
