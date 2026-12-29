import {
  MODERATION_PLAYER_REASONS,
  MODERATION_PLAYER_REPORTS,
  MODERATION_PLAYER_SORTS,
  MODERATION_PLAYER_STATES,
  playerReasonLabel,
  togglePlayerReason,
  type ModerationPlayerFilter,
  type ModerationPlayerSort,
} from '@joutio/client/moderation'
import { CrownSimpleIcon, ShieldCheckIcon } from '@phosphor-icons/react'
import { useT, type MessageKey } from '@/lib/i18n'
import { Chip, ListRow, RadioGroup, SectionHeader } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-raised'

type ChoiceProps<T extends string> = { title: string; options: readonly { value: T; label: MessageKey }[]; value: T; onChange: (value: T) => void }

function Choice<T extends string>({ title, options, value, onChange }: ChoiceProps<T>) {
  const t = useT()
  return (
    <RadioGroup label={title} className={CARD}>
      {options.map((option, index) => (
        <ListRow key={option.value} label={t(option.label)} control="radio" on={option.value === value} onToggle={() => onChange(option.value)} last={index === options.length - 1} />
      ))}
    </RadioGroup>
  )
}

export type PlayerFiltersFormProps = {
  filter: ModerationPlayerFilter
  onFilter: (filter: ModerationPlayerFilter) => void
  sort: ModerationPlayerSort
  onSort: (sort: ModerationPlayerSort) => void
}

/** Signalements, motifs, compte et tri : contenu de la feuille Filtres de Modération › Joueurs. */
export function PlayerFiltersForm({ filter, onFilter, sort, onSort }: PlayerFiltersFormProps) {
  const t = useT()
  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <SectionHeader title={t('workshop.reports')} />
        <Choice title={t('workshop.reports')} options={MODERATION_PLAYER_REPORTS} value={filter.reports} onChange={(reports) => onFilter({ ...filter, reports })} />
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.reasons')} />
        <div className="flex flex-wrap gap-2">
          {MODERATION_PLAYER_REASONS.map((reason) => (
            <Chip key={reason} selected={filter.reasons.includes(reason)} onClick={() => onFilter({ ...filter, reasons: togglePlayerReason(filter.reasons, reason) })}>
              {playerReasonLabel(reason, t)}
            </Chip>
          ))}
        </div>
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('settings.account')} />
        <Choice title={t('settings.account')} options={MODERATION_PLAYER_STATES} value={filter.state} onChange={(state) => onFilter({ ...filter, state })} />
        <div className={CARD}>
          <ListRow icon={CrownSimpleIcon} label={t('premium.title')} control="toggle" on={filter.premium} onToggle={() => onFilter({ ...filter, premium: !filter.premium })} />
          <ListRow icon={ShieldCheckIcon} label={t('moderation.staff')} control="toggle" on={filter.staff} onToggle={() => onFilter({ ...filter, staff: !filter.staff })} last />
        </div>
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('topics.sortBy')} />
        <Choice title={t('topics.sortBy')} options={MODERATION_PLAYER_SORTS} value={sort} onChange={onSort} />
      </section>
    </div>
  )
}
