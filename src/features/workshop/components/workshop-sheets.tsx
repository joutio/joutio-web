import { zodResolver } from '@hookform/resolvers/zod'
import { tierKey } from '@joutio/client/core/i18n'
import type { Language } from '@joutio/client/core/types'
import { titleLabel } from '@joutio/client/topics'
import {
  changedTitleLanguages,
  MAX_DESCRIPTION,
  MAX_NAME,
  TITLE_MAX_LENGTH,
  titlesDraft,
  topicDescriptionsSchema,
  topicNamesSchema,
  topicTitlesSchema,
  type Localized,
  type TitleLanguage,
  type TitlesDraft,
  type TopicTitles,
  type WorkshopTopicScreen,
} from '@joutio/client/workshop'
import { useState } from 'react'
import { Controller, useForm, useFormState, useWatch } from 'react-hook-form'
import { formatNumber } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { Badge, Button, Field, ImagePicker, ListRow, MobileSheet, RadioGroup, Segmented, tokens, type CategoryCode } from '@/ui'
import { useImageUpload } from '../hooks/use-image-upload'

const UNIVERSES = Object.keys(tokens.category) as CategoryCode[]

/** Univers d'un sujet : feuille à 17 choix, appliquée au choix. */
export function UniverseSheet({ open, value, onClose, onChange }: { open: boolean; value: string; onClose: () => void; onChange: (category: CategoryCode) => void }) {
  const t = useT()
  return (
    <MobileSheet open={open} onClose={onClose} title={t('workshop.universe')} tall>
      <RadioGroup label={t('workshop.universe')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {UNIVERSES.map((option, index) => (
          <ListRow
            key={option}
            label={tokens.category[option].label}
            control="radio"
            on={value === option}
            onToggle={() => {
              onChange(option)
              onClose()
            }}
            last={index === UNIVERSES.length - 1}
          />
        ))}
      </RadioGroup>
    </MobileSheet>
  )
}

/**
 * Nom du sujet dans sa feuille (`creation.md` § 2) : onglets Français / English, et dessous le champ de la langue
 * choisie. Le français est obligatoire ; en anglais, l'aide rappelle le texte français. L'appelant change la clé à
 * chaque ouverture pour repartir des valeurs enregistrées.
 */
export function LocalizedFieldSheet({ open, title, label, initial, placeholder, saving, onClose, onSave }: {
  open: boolean
  title: string
  label: string
  initial: Localized
  placeholder: Localized
  saving?: boolean
  onClose: () => void
  onSave: (value: Localized) => void
}) {
  const t = useT()
  const [language, setLanguage] = useState<Language>('fr')
  const form = useForm({ resolver: zodResolver(topicNamesSchema), mode: 'onChange', defaultValues: initial })
  const french = useWatch({ control: form.control, name: 'fr' })
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button full loading={saving} disabled={!form.formState.isValid} onClick={() => void form.handleSubmit(onSave)()}>
          {t('settings.save')}
        </Button>
      }
    >
      <div className="grid gap-4">
        <Segmented
          label={t('workshop.language')}
          options={[
            { value: 'fr', label: 'Français' },
            { value: 'en', label: 'English' },
          ]}
          value={language}
          onChange={setLanguage}
        />
        <Controller
          key={language}
          control={form.control}
          name={language}
          render={({ field }) => (
            <Field
              label={language === 'fr' ? label : t('workshop.inEnglish', { label })}
              placeholder={placeholder[language]}
              hint={language === 'en' ? t('workshop.englishHint', { text: french.trim() || '—' }) : undefined}
              value={field.value}
              maxLength={MAX_NAME}
              counter={`${field.value.length} / ${MAX_NAME}`}
              onChange={(event) => field.onChange(event.target.value)}
            />
          )}
        />
      </div>
    </MobileSheet>
  )
}

/** Description du sujet (2026-11-13) : une par langue comme le nom, facultative ; seules les langues modifiées partent. */
export function DescriptionSheet({ open, initial, saving, onClose, onSave }: {
  open: boolean
  initial: Localized
  saving?: boolean
  onClose: () => void
  onSave: (changes: { language: Language; description: string | null }[]) => void
}) {
  const t = useT()
  const [language, setLanguage] = useState<Language>('fr')
  const form = useForm({ resolver: zodResolver(topicDescriptionsSchema), mode: 'onChange', defaultValues: initial })
  const { isValid } = useFormState({ control: form.control })
  const draft = useWatch({ control: form.control })
  const changesOf = (values: Localized) =>
    (['fr', 'en'] as const)
      .filter((code) => values[code].trim() !== initial[code].trim())
      .map((code) => ({ language: code, description: values[code].trim() === '' ? null : values[code].trim() }))
  const changed = (['fr', 'en'] as const).some((code) => (draft[code] ?? '').trim() !== initial[code].trim())
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={t('workshop.description')}
      subtitle={t('workshop.descriptionSub')}
      footer={
        <Button full loading={saving} disabled={!changed || !isValid} onClick={() => void form.handleSubmit((values) => onSave(changesOf(values)))()}>
          {t('settings.save')}
        </Button>
      }
    >
      <div className="grid gap-4">
        <Segmented
          label={t('workshop.language')}
          options={[
            { value: 'fr', label: 'Français' },
            { value: 'en', label: 'English' },
          ]}
          value={language}
          onChange={setLanguage}
        />
        <Controller
          key={language}
          control={form.control}
          name={language}
          render={({ field }) => (
            <Field
              label={language === 'fr' ? t('workshop.description') : t('workshop.inEnglish', { label: t('workshop.description') })}
              placeholder={language === 'fr' ? t('workshop.descriptionPlaceholder') : 'What players will find in this topic'}
              hint={language === 'en' ? t('workshop.englishHint', { text: (draft.fr ?? '').trim() || '—' }) : undefined}
              multiline
              value={field.value}
              maxLength={MAX_DESCRIPTION}
              counter={`${field.value.length} / ${MAX_DESCRIPTION}`}
              onChange={(event) => field.onChange(event.target.value)}
            />
          )}
        />
      </div>
    </MobileSheet>
  )
}

/** Vignette ou pictogramme du sujet : l'image s'applique dès l'envoi, la corbeille la retire. */
export function TopicImageSheet({ open, title, subtitle, hint, image, png = false, onClose, onChange }: {
  open: boolean
  title: string
  subtitle: string
  hint: string
  image: string | null | undefined
  png?: boolean
  onClose: () => void
  onChange: (url: string | null) => void
}) {
  const { progress, progressHint, pick, field } = useImageUpload(onChange, png)
  return (
    <MobileSheet open={open} onClose={onClose} title={title} subtitle={subtitle}>
      <ImagePicker image={image ?? undefined} hint={progressHint ?? hint} progress={progress} onPick={pick} onRemove={() => onChange(null)} />
      {field}
    </MobileSheet>
  )
}

/**
 * Titres par palier (`creation.md` § 4, Titres, 2026-11-13) : le créateur nomme librement chacun des 7 paliers, en
 * français et en anglais. Un champ vide garde le repli « Or · Sujet », affiché en indication. Un seul Enregistrer,
 * actif quand le brouillon change ; chaque palier montre son seuil d'XP (`tiers` de Mon sujet). Monter avec une `key` à
 * chaque ouverture : le brouillon repart des titres enregistrés.
 */
export function TopicTitlesSheet({ open, topicName, titles, tiers, saving, onClose, onSave }: {
  open: boolean
  topicName: string
  titles: TopicTitles
  tiers: WorkshopTopicScreen['tiers']
  saving?: boolean
  onClose: () => void
  onSave: (draft: TitlesDraft) => void
}) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const [tab, setTab] = useState<TitleLanguage>('fr')
  const form = useForm<TitlesDraft>({ resolver: zodResolver(topicTitlesSchema), mode: 'onChange', defaultValues: titlesDraft(titles) })
  const [french, english] = useWatch({ control: form.control, name: ['fr', 'en'] })
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={t('workshop.titles')}
      subtitle={topicName}
      tall
      footer={
        <Button full loading={saving} disabled={!form.formState.isValid || changedTitleLanguages(titles, { fr: french, en: english }).length === 0} onClick={() => void form.handleSubmit(onSave)()}>
          {t('settings.save')}
        </Button>
      }
    >
      <div className="grid gap-4">
        <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t('workshop.titlesText', { topic: topicName })}</p>
        <Segmented
          label={t('workshop.language')}
          options={[
            { value: 'fr', label: 'Français' },
            { value: 'en', label: 'English' },
          ]}
          value={tab}
          onChange={setTab}
        />
        {tiers.map(({ tier, xpThreshold }) => (
          <div key={`${tab}-${tier}`} className="grid gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="tier" tier={tier}>
                {t(tierKey(tier))}
              </Badge>
              <span className="jo-type-caption text-jo-muted">{t('common.xp', { xp: formatNumber(xpThreshold, language) })}</span>
            </div>
            <Controller
              control={form.control}
              name={`${tab}.${tier}`}
              render={({ field }) => (
                <Field
                  label={t(tab === 'en' ? 'workshop.titleLabelEn' : 'workshop.titleLabel', { tier: t(tierKey(tier)) })}
                  placeholder={tab === 'en' ? titleLabel({ tier, topicName, custom: french[tier] }, 'fr') : t('workshop.tierTitle', { tier: t(tierKey(tier)), topic: topicName })}
                  value={field.value}
                  maxLength={TITLE_MAX_LENGTH}
                  counter={`${field.value.length} / ${TITLE_MAX_LENGTH}`}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              )}
            />
          </div>
        ))}
      </div>
    </MobileSheet>
  )
}
