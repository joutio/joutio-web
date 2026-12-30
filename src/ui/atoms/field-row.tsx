import { WarningCircleIcon } from '@phosphor-icons/react'
import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '../lib/cn'

export type FieldRowProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  /** Aide, montrée pendant la saisie seulement. */
  hint?: string
  /** Toujours visible, à la place de l'aide. */
  error?: string
  /** Texte libre, par exemple `12 / 80`, montré pendant la saisie seulement. */
  counter?: string
  multiline?: boolean
  /** Dernière ligne de la carte : sans filet. */
  last?: boolean
}

/**
 * Champ posé dans une carte, comme une `ListRow` : le libellé au-dessus de la saisie, sans cadre propre. Toute la ligne donne le
 * focus ; un trait `accent` la signale. Pour quelques champs d'une même chose (Éditer le profil) ; ailleurs, `Field`.
 */
export function FieldRow({ label, hint, error, counter, multiline = false, last = false, id, className, ...props }: FieldRowProps) {
  const generated = useId()
  const inputId = id ?? generated
  const labelId = `${inputId}-label`
  const messageId = `${inputId}-message`
  const shared = {
    id: inputId,
    // Le compteur et l'aide sont dans l'étiquette, pour que toute la ligne donne le focus, mais pas dans le nom du champ.
    'aria-labelledby': labelId,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? messageId : undefined,
    className: 'jo-type-body w-full min-w-0 resize-none bg-transparent text-jo-text outline-none placeholder:text-jo-muted',
  }
  return (
    <label
      htmlFor={inputId}
      className={cn(
        'jo-transition group grid cursor-text gap-0.5 px-4 py-2.5 focus-within:shadow-[inset_2px_0_0_var(--jo-accent)]',
        !last && 'border-b border-jo-border',
        error && 'shadow-[inset_2px_0_0_var(--jo-wrong)] focus-within:shadow-[inset_2px_0_0_var(--jo-wrong)]',
        className,
      )}
    >
      <span className="jo-type-caption flex justify-between gap-2 text-jo-muted">
        <span id={labelId}>{label}</span>
        {counter && <span className={cn('font-mono opacity-0 group-focus-within:opacity-100', error && 'text-jo-wrong opacity-100')}>{counter}</span>}
      </span>
      {multiline ? <textarea {...shared} rows={2} {...(props as TextareaHTMLAttributes<HTMLTextAreaElement>)} className={cn(shared.className, '[field-sizing:content]')} /> : <input {...shared} {...props} />}
      {error ? (
        <span id={messageId} role="alert" className="jo-type-caption flex items-center gap-1 text-jo-wrong">
          <WarningCircleIcon size={16} weight="fill" className="flex-none" aria-hidden />
          {error}
        </span>
      ) : (
        hint && (
          <span id={messageId} className="jo-type-caption hidden text-jo-muted group-focus-within:block">
            {hint}
          </span>
        )
      )}
    </label>
  )
}
