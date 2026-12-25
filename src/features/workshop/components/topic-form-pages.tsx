import { zodResolver } from '@hookform/resolvers/zod'
import { tierKey } from '@joutio/client/core/i18n'
import type { Language } from '@joutio/client/core/types'
import { titleLabel } from '@joutio/client/topics'
import {
  changedTitleLanguages,
  createTopicSchema,
  MAX_DESCRIPTION,
  MAX_NAME,
  MAX_REJECT,
  rejectQuestionSchema,
  TITLE_MAX_LENGTH,
  tierTitlesOf,
  titlesDraft,
  topicDescriptionsSchema,
  topicNamesSchema,
  topicTitlesSchema,
  useClearTopicDescription,
  useCreateTopic,
  useRejectQuestion,
  useUpdateTopicDescription,
  useUpdateTopicName,
  useUpdateTopicTitles,
  useWorkshopTopicScreen,
  type Localized,
  type TitleLanguage,
  type TitlesDraft,
  type WorkshopTopicScreen,
} from '@joutio/client/workshop'
import { useState, type ReactNode } from 'react'
import { Controller, useForm, useFormState, useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { formatNumber } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Badge, Button, Field, FormScreen, ListRow, Notice, Skeleton, tokens, type CategoryCode } from '@/ui'
import { useSameNameTopic, useWorkshopCommand } from '../hooks/use-workshop'
import { UniverseSheet } from './workshop-sheets'

/**
 * Formulaires de l'atelier, chacun son écran (`formulaires.md` § FormScreen) : jamais une feuille. Retour après succès ;
 * un refus de plafond ouvre la feuille Premium, comme partout dans l'atelier.
 */
const LANGUAGES = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
] as const

/** Nouveau sujet : le nom et l'univers suffisent, le reste se règle sur la page du sujet. */
export function NewTopicPage() {
  const t = useT()
  const navigate = useNavigate()
  const back = useBack(ROUTES.myTopics)
  const createTopic = useCreateTopic()
  const create = useWorkshopCommand({ error: 'workshop.createError' })
  // Le nom se valide ; l'univers, choisi dans sa feuille, est toujours un code valide.
  const form = useForm({ resolver: zodResolver(createTopicSchema.pick({ name: true })), mode: 'onChange', defaultValues: { name: '' } })
  const name = useWatch({ control: form.control, name: 'name' })
  const [category, setCategory] = useState<CategoryCode>('GENERAL')
  const [universeOpen, setUniverseOpen] = useState(false)
  const sameName = useSameNameTopic(name)
  const submit = form.handleSubmit((values) => {
    let topicId = ''
    void create.leave(
      async () => {
        topicId = (await createTopic.mutateAsync({ body: { names: { fr: values.name }, description: null, category, bannerUrl: null } })).topicId
      },
      () => void navigate(ROUTES.myTopic(topicId), { replace: true }),
    )
  })
  return (
    <FormScreen
      title={t('workshop.newTopic')}
      back={t('nav.home')}
      onBack={back}
      overlay={<UniverseSheet open={universeOpen} value={category} onClose={() => setUniverseOpen(false)} onChange={setCategory} />}
      footer={
        <Button full size="L" loading={create.pending} disabled={!form.formState.isValid} onClick={() => void submit()}>
          {t('workshop.createDraft')}
        </Button>
      }
    >
      <Controller
        control={form.control}
        name="name"
        render={({ field }) => (
          <Field label={t('workshop.nameFr')} placeholder={t('workshop.namePlaceholderFr')} value={field.value} maxLength={MAX_NAME} counter={`${field.value.length} / ${MAX_NAME}`} onChange={(event) => field.onChange(event.target.value)} />
        )}
      />
      {sameName && (
        <Notice tone="warning" title={t('workshop.duplicateName')} action={{ label: t('workshop.duplicateNameOpen'), onClick: () => void navigate(ROUTES.topic(sameName.topicId), { replace: true }) }} message={sameName.name} />
      )}
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        <ListRow label={t('workshop.universe')} control="chevron" value={tokens.category[category].label} onClick={() => setUniverseOpen(true)} last />
      </div>
      <p className="jo-type-caption m-0 text-pretty text-jo-muted">{t('workshop.newTopicText')}</p>
    </FormScreen>
  )
}

/** Attend le sujet avant de monter le formulaire : le brouillon part des valeurs enregistrées. */
function TopicForm({ title, children }: { title: string; children: (data: WorkshopTopicScreen, back: () => void) => ReactNode }) {
  const t = useT()
  const { topicId = '' } = useParams()
  const back = useBack(ROUTES.myTopic(topicId))
  const data = useWorkshopTopicScreen(topicId).data
  if (data) return children(data, back)
  return (
    <FormScreen title={title} back={t('pending.topic')} onBack={back} footer={<Button full size="L" disabled>{t('settings.save')}</Button>}>
      <Skeleton shape="row" />
      <Skeleton shape="card" />
    </FormScreen>
  )
}

export function TopicNamePage() {
  const t = useT()
  const { topicId = '' } = useParams()
  return <TopicForm title={t('workshop.name')}>{(data, back) => <NameForm topicId={topicId} data={data} back={back} />}</TopicForm>
}

function NameForm({ topicId, data, back }: { topicId: string; data: WorkshopTopicScreen; back: () => void }) {
  const t = useT()
  const updateName = useUpdateTopicName()
  const rename = useWorkshopCommand({ error: 'workshop.nameError' })
  const [initial] = useState<Localized>(() => ({ fr: data.names.fr ?? '', en: data.names.en ?? '' }))
  const [language, setLanguage] = useState<Language>('fr')
  const form = useForm({ resolver: zodResolver(topicNamesSchema), mode: 'onChange', defaultValues: initial })
  const french = useWatch({ control: form.control, name: 'fr' })
  const submit = form.handleSubmit((next) => {
    // Une action par langue modifiée (l'anglais vide reste tel quel) ; le retour attend qu'elles soient acceptées.
    const changed = (['fr', 'en'] as const).filter((code) => next[code] !== '' && next[code] !== initial[code])
    if (changed.length === 0) return back()
    void rename.leave(() => Promise.all(changed.map((code) => updateName.mutateAsync({ path: { topicId, language: code }, body: { name: next[code] } }))), back)
  })
  return (
    <FormScreen
      title={t('workshop.name')}
      back={t('pending.topic')}
      onBack={back}
      footer={
        <Button full size="L" loading={rename.pending} disabled={!form.formState.isValid} onClick={() => void submit()}>
          {t('settings.save')}
        </Button>
      }
      tabs={{
        label: t('workshop.language'),
        value: language,
        onChange: setLanguage,
        pages: LANGUAGES.map(({ value, label }) => ({
          value,
          label,
          content: (
            <Controller
              control={form.control}
              name={value}
              render={({ field }) => (
                <Field
                  label={t(value === 'fr' ? 'workshop.nameFr' : 'workshop.nameEn')}
                  placeholder={t(value === 'fr' ? 'workshop.namePlaceholderFr' : 'workshop.namePlaceholderEn')}
                  hint={value === 'en' ? t('workshop.englishHint', { text: french.trim() || '—' }) : undefined}
                  error={french.trim() === '' ? t('workshop.nameMissing') : undefined}
                  value={field.value}
                  maxLength={MAX_NAME}
                  counter={`${field.value.length} / ${MAX_NAME}`}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              )}
            />
          ),
        })),
      }}
    />
  )
}

/** Description (2026-11-13) : une par langue comme le nom, facultative ; seules les langues modifiées partent. */
export function TopicDescriptionPage() {
  const t = useT()
  const { topicId = '' } = useParams()
  return <TopicForm title={t('workshop.description')}>{(data, back) => <DescriptionForm topicId={topicId} data={data} back={back} />}</TopicForm>
}

function DescriptionForm({ topicId, data, back }: { topicId: string; data: WorkshopTopicScreen; back: () => void }) {
  const t = useT()
  const updateDescription = useUpdateTopicDescription()
  const clearDescription = useClearTopicDescription()
  const describe = useWorkshopCommand({ error: 'workshop.descriptionError' })
  const [initial] = useState<Localized>(() => ({ fr: data.descriptions.fr ?? '', en: data.descriptions.en ?? '' }))
  const [language, setLanguage] = useState<Language>('fr')
  const form = useForm({ resolver: zodResolver(topicDescriptionsSchema), mode: 'onChange', defaultValues: initial })
  const { isValid } = useFormState({ control: form.control })
  const draft = useWatch({ control: form.control })
  const changed = (['fr', 'en'] as const).some((code) => (draft[code] ?? '').trim() !== initial[code].trim())
  const submit = form.handleSubmit((values) => {
    const changes = (['fr', 'en'] as const).filter((code) => values[code].trim() !== initial[code].trim())
    // Une action par langue modifiée (vide : la description de la langue est effacée).
    void describe.leave(
      () =>
        Promise.all(
          changes.map((code) =>
            values[code].trim() === ''
              ? clearDescription.mutateAsync({ path: { topicId, language: code } })
              : updateDescription.mutateAsync({ path: { topicId, language: code }, body: { description: values[code].trim() } }),
          ),
        ),
      back,
    )
  })
  return (
    <FormScreen
      title={t('workshop.description')}
      subtitle={t('workshop.descriptionSub')}
      back={t('pending.topic')}
      onBack={back}
      footer={
        <Button full size="L" loading={describe.pending} disabled={!changed || !isValid} onClick={() => void submit()}>
          {t('settings.save')}
        </Button>
      }
      tabs={{
        label: t('workshop.language'),
        value: language,
        onChange: setLanguage,
        pages: LANGUAGES.map(({ value, label }) => ({
          value,
          label,
          content: (
            <Controller
              control={form.control}
              name={value}
              render={({ field }) => (
                <Field
                  label={t(value === 'fr' ? 'workshop.descriptionFr' : 'workshop.descriptionEn')}
                  placeholder={t(value === 'fr' ? 'workshop.descriptionPlaceholderFr' : 'workshop.descriptionPlaceholderEn')}
                  hint={value === 'en' ? t('workshop.englishHint', { text: (draft.fr ?? '').trim() || '—' }) : undefined}
                  multiline
                  value={field.value}
                  maxLength={MAX_DESCRIPTION}
                  counter={`${field.value.length} / ${MAX_DESCRIPTION}`}
                  onChange={(event) => field.onChange(event.target.value)}
                />
              )}
            />
          ),
        })),
      }}
    />
  )
}

/**
 * Titres par palier (`creation.md` § 4, Titres, 2026-11-13) : le créateur nomme librement chacun des 7 paliers, en
 * français et en anglais. Un champ vide garde le repli « Or · Sujet », affiché en indication. Un seul Enregistrer,
 * actif quand le brouillon change ; chaque palier montre son seuil d'XP (`tiers` de Mon sujet).
 */
export function TopicTitlesPage() {
  const t = useT()
  const { topicId = '' } = useParams()
  return <TopicForm title={t('workshop.titles')}>{(data, back) => <TitlesForm topicId={topicId} data={data} back={back} />}</TopicForm>
}

function TitlesForm({ topicId, data, back }: { topicId: string; data: WorkshopTopicScreen; back: () => void }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const updateTitles = useUpdateTopicTitles()
  const command = useWorkshopCommand({ success: 'workshop.titlesSaved', error: 'workshop.titlesError' })
  const [titles] = useState(() => data.titles)
  const [tab, setTab] = useState<TitleLanguage>('fr')
  const form = useForm<TitlesDraft>({ resolver: zodResolver(topicTitlesSchema), mode: 'onChange', defaultValues: titlesDraft(titles) })
  const [french, english] = useWatch({ control: form.control, name: ['fr', 'en'] })
  const topicName = data.names[language] || (data.names.fr ?? '')
  // Une action par langue modifiée (vide : les titres de la langue sont retirés).
  const submit = form.handleSubmit((next) =>
    command.leave(
      () => Promise.all(changedTitleLanguages(titles, next).map((code) => updateTitles.mutateAsync({ path: { topicId, language: code }, body: { titles: tierTitlesOf(next, code) } }))),
      back,
    ),
  )
  return (
    <FormScreen
      title={t('workshop.titles')}
      subtitle={topicName}
      back={t('pending.topic')}
      onBack={back}
      footer={
        <Button full size="L" loading={command.pending} disabled={!form.formState.isValid || changedTitleLanguages(titles, { fr: french, en: english }).length === 0} onClick={() => void submit()}>
          {t('settings.save')}
        </Button>
      }
      tabs={{
        label: t('workshop.language'),
        value: tab,
        onChange: setTab,
        header: <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t('workshop.titlesText', { topic: topicName })}</p>,
        pages: LANGUAGES.map(({ value, label }) => ({
          value,
          label,
          content: data.tiers.map(({ tier, xpThreshold }) => (
            <div key={tier} className="grid gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="tier" tier={tier}>
                  {t(tierKey(tier))}
                </Badge>
                <span className="jo-type-caption text-jo-muted">{t('common.xp', { xp: formatNumber(xpThreshold, language) })}</span>
              </div>
              <Controller
                control={form.control}
                name={`${value}.${tier}`}
                render={({ field }) => (
                  <Field
                    label={t(value === 'fr' ? 'workshop.titleLabelFr' : 'workshop.titleLabelEn', { tier: t(tierKey(tier)) })}
                    placeholder={value === 'en' ? titleLabel({ tier, topicName, custom: french[tier] }, 'fr') : t('workshop.tierTitle', { tier: t(tierKey(tier)), topic: topicName })}
                    value={field.value}
                    maxLength={TITLE_MAX_LENGTH}
                    counter={`${field.value.length} / ${TITLE_MAX_LENGTH}`}
                    onChange={(event) => field.onChange(event.target.value)}
                  />
                )}
              />
            </div>
          )),
        })),
      }}
    />
  )
}

/** Rejeter une question : le motif est obligatoire et part au rédacteur. */
export function RejectQuestionPage() {
  const t = useT()
  const { topicId = '', questionId = '' } = useParams()
  const back = useBack(ROUTES.topicModeration(topicId))
  const rejectQuestion = useRejectQuestion()
  const reject = useWorkshopCommand({ success: 'workshop.rejected', error: 'workshop.rejectError' })
  const form = useForm({ resolver: zodResolver(rejectQuestionSchema), mode: 'onChange', defaultValues: { reason: '' } })
  const submit = form.handleSubmit(({ reason }) => reject.leave(() => rejectQuestion.mutateAsync({ path: { questionId }, body: { reason } }), back))
  return (
    <FormScreen
      title={t('workshop.rejectTitle')}
      back={t('workshop.moderation')}
      onBack={back}
      footer={
        <Button full size="L" variant="tinted" tone="destructive" disabled={!form.formState.isValid} loading={reject.pending} onClick={() => void submit()}>
          {t('workshop.reject')}
        </Button>
      }
    >
      <Controller
        control={form.control}
        name="reason"
        render={({ field }) => (
          <Field label={t('workshop.rejectReason')} placeholder={t('workshop.rejectPlaceholder')} multiline value={field.value} maxLength={MAX_REJECT} counter={`${field.value.length} / ${MAX_REJECT}`} onChange={(event) => field.onChange(event.target.value)} />
        )}
      />
    </FormScreen>
  )
}
