import { Button, type ButtonProps } from './button'

export type FloatingButtonProps = Omit<ButtonProps, 'variant' | 'tone' | 'size' | 'full' | 'subtitle' | 'meta' | 'iconPlacement'>

/**
 * Action de création d'un écran : `Button` `filled` à la largeur de son contenu, posé dans le slot `floating` de
 * `Screen`, en bas à droite au-dessus de la bottom nav. Même arrondi que les autres boutons, sans ombre.
 */
export function FloatingButton(props: FloatingButtonProps) {
  return <Button {...props} />
}
