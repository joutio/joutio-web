import { STAFF_MEDIA_SORTS, STAFF_MEDIA_SOURCES, STAFF_MEDIA_USES, type StaffMediaFilter, type StaffMediaSort, type StaffMediaUse } from '@joutio/client/moderation'
import { useT, type MessageKey } from '@/lib/i18n'
import { Chip, ListRow, RadioGroup, SectionHeader } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-raised'

type ChoiceProps<T extends string> = { title: string; options: readonly { value: T; label: MessageKey }[]; value: T; onChange: (value: T) => void }

function Choice<T extends string>({ title, options, value, onChange }: ChoiceProps<T>) {
  const t = useT()
  return (
    <section className="grid gap-3">
      <SectionHeader title={title} />
      <RadioGroup label={title} className={CARD}>
        {options.map((option, index) => (
          <ListRow key={option.value} label={t(option.label)} control="radio" on={option.value === value} onToggle={() => onChange(option.value)} last={index === options.length - 1} />
        ))}
      </RadioGroup>
    </section>
  )
}

export type MediaFiltersFormProps = {
  filter: StaffMediaFilter
  onFilter: (filter: StaffMediaFilter) => void
  sort: StaffMediaSort
  onSort: (sort: StaffMediaSort) => void
}

/** Utilisation (plusieurs, qui s'ajoutent), qui l'a ajoutée et tri : contenu du sheet « Trier et filtrer » de Modération › Médias. */
export function MediaFiltersForm({ filter, onFilter, sort, onSort }: MediaFiltersFormProps) {
  const t = useT()
  const toggle = (use: StaffMediaUse) => onFilter({ ...filter, uses: filter.uses.includes(use) ? filter.uses.filter((value) => value !== use) : [...filter.uses, use] })
  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.mediaUse')} />
        <div className="flex flex-wrap gap-2">
          {STAFF_MEDIA_USES.map(({ value, label }) => (
            <Chip key={value} selected={filter.uses.includes(value)} onClick={() => toggle(value)}>
              {t(label)}
            </Chip>
          ))}
        </div>
      </section>
      <Choice title={t('moderation.mediaAddedBy')} options={STAFF_MEDIA_SOURCES} value={filter.source} onChange={(source) => onFilter({ ...filter, source })} />
      <Choice title={t('topics.sortBy')} options={STAFF_MEDIA_SORTS} value={sort} onChange={onSort} />
    </div>
  )
}
