import { useT, type MessageKey } from '@/lib/i18n'
import { ListRow, MobileSheet, RadioGroup } from '@/ui'

export type SortOption<T extends string> = { value: T; label: MessageKey }

export type SortSheetProps<T extends string> = {
  open: boolean
  onClose: () => void
  sorts: readonly SortOption<T>[]
  value: T
  onChange: (value: T) => void
}

/** Tri seul, ouvert par `ListSummary` : le choix s'applique et referme la feuille. */
export function SortSheet<T extends string>({ open, onClose, sorts, value, onChange }: SortSheetProps<T>) {
  const t = useT()
  return (
    <MobileSheet open={open} onClose={onClose} title={t('common.sort')}>
      <RadioGroup label={t('common.sort')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {sorts.map((option, index) => (
          <ListRow
            key={option.value}
            label={t(option.label)}
            control="radio"
            on={value === option.value}
            onToggle={() => {
              onChange(option.value)
              onClose()
            }}
            last={index === sorts.length - 1}
          />
        ))}
      </RadioGroup>
    </MobileSheet>
  )
}
