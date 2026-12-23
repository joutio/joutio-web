import { zodResolver } from '@hookform/resolvers/zod'
import type { Language } from '@joutio/client/core/types'
import {
  buildQuestionPlan,
  draftFromQuestion,
  emptyDraft,
  frenchFilled,
  MAX_ALT,
  MAX_ANSWER,
  MAX_QUESTION,
  missingAlt,
  questionDraftSchema,
  translationStatus,
  useArchiveQuestion,
  useClearQuestionImage,
  useCloseQuestionReports,
  useCreateQuestion,
  useDeleteQuestion,
  useQuestionEditorScreen,
  useRestoreQuestion,
  useUpdateQuestionContent,
  useUpdateQuestionCorrectAnswer,
  useUpdateQuestionImage,
  useWorkshopTopicScreen,
  type QuestionDraft,
  type QuestionEditorScreen,
  type QuestionOperation,
} from '@joutio/client/workshop'
import { ArchiveIcon, ArrowCounterClockwiseIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useForm, useFormState, useWatch } from 'react-hook-form'
import { useParams, useSearchParams } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { AnswerEditorRow, Button, cn, EmptyState, Field, ImagePicker, ListRow, MobileTopBar, Notice, RadioGroup, Screen, SectionHeader, Segmented, Skeleton } from '@/ui'
import { useImageUpload } from '../hooks/use-image-upload'
import { useCreationQuota, useWorkshopCommand } from '../hooks/use-workshop'
import { FrozenNotice } from './frozen-notice'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/**
 * Éditeur de question (`creation.md` § 1 et § 2, lab `QuestionEditor`), modale plein écran, comme le mobile : une
 * nouvelle question s'ouvre vide, une question existante attend sa lecture (`QuestionEditorScreen`) avant le
 * formulaire. `?resolve=1` : ouverte depuis un signalement, l'enregistrement clôt ses signalements ouverts.
 */
export function QuestionEditorPage() {
  const { topicId = '', questionId: routeId = 'new' } = useParams()
  const [params] = useSearchParams()
  const resolveReports = params.get('resolve') === '1'
  if (routeId === 'new') return <QuestionForm topicId={topicId} resolveReports={false} />
  return <ExistingQuestion key={routeId} topicId={topicId} questionId={routeId} resolveReports={resolveReports} />
}

function ExistingQuestion({ topicId, questionId, resolveReports }: { topicId: string; questionId: string; resolveReports: boolean }) {
  const t = useT()
  const close = useBack(ROUTES.topicQuestions(topicId))
  const screen = useQuestionEditorScreen(topicId, questionId)
  if (screen.data) return <QuestionForm topicId={topicId} original={screen.data} resolveReports={resolveReports} />
  return (
    <Screen header={<MobileTopBar variant="modal" title={t('workshop.question')} cancel={t('common.cancel')} onCancel={close} />}>
      {screen.isError ? (
        <EmptyState
          className="pt-16"
          icon={WarningCircleIcon}
          title={t('workshop.questionUnavailable')}
          description={t('workshop.questionUnavailableText')}
          action={
            <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 p-4" aria-label={t('common.loading')}>
          <Skeleton shape="card" />
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </div>
      )}
    </Screen>
  )
}

/**
 * Le formulaire : image facultative, onglets Français / English, puis la question, la description de l'image et les
 * quatre réponses de la langue choisie ; « Juste » sur la bonne, commune aux deux langues. Enregistrer s'active quand
 * tout est rempli et que la question se modifie (`EDIT`) ; seuls les champs modifiés partent, une action chacun, l'une
 * après l'autre : un refus arrête le plan et la modale reste ouverte sur le brouillon.
 */
function QuestionForm({ topicId, original, resolveReports }: { topicId: string; original?: QuestionEditorScreen; resolveReports: boolean }) {
  const t = useT()
  const close = useBack(ROUTES.topicQuestions(topicId))
  const quota = useCreationQuota()
  // Un rédacteur propose : sa question attend la validation d'un administrateur (`creation.md` § 1).
  const writer = useWorkshopTopicScreen(topicId).data?.role === 'WRITER'
  const createQuestion = useCreateQuestion()
  const updateContent = useUpdateQuestionContent()
  const updateCorrectAnswer = useUpdateQuestionCorrectAnswer()
  const updateImage = useUpdateQuestionImage()
  const clearImage = useClearQuestionImage()
  const closeReports = useCloseQuestionReports()
  const archiveQuestion = useArchiveQuestion()
  const restoreQuestion = useRestoreQuestion()
  const deleteQuestion = useDeleteQuestion()
  const save = useWorkshopCommand({ success: resolveReports ? 'workshop.reportsClosed' : undefined, error: 'workshop.questionError' })
  const lifecycle = useWorkshopCommand({ error: 'workshop.lifecycleError' })
  const remove = useWorkshopCommand({ error: 'workshop.questionDeleteError' })
  const questionId = original?.questionId
  // Image enregistrée : une autre URL est une image choisie ici, dont la description devient obligatoire.
  const savedImage = original?.imageUrl ?? undefined
  const form = useForm<QuestionDraft>({
    resolver: zodResolver(questionDraftSchema(savedImage)),
    mode: 'onChange',
    defaultValues: original ? draftFromQuestion(original) : emptyDraft(),
  })
  const { isValid } = useFormState({ control: form.control })
  const [texts, answersByLanguage, correct, imageUrl, alt] = useWatch({ control: form.control, name: ['texts', 'answers', 'correct', 'imageUrl', 'alt'] })
  const draft: QuestionDraft = { texts, answers: answersByLanguage, correct, imageUrl, alt }
  const validate = { shouldValidate: true }
  const [language, setLanguage] = useState<Language>('fr')
  const image = useImageUpload((url) => form.setValue('imageUrl', url, validate))

  const actions = original?.actions ?? []
  const english = translationStatus(draft)
  const filled = frenchFilled(draft)
  const altMissing = missingAlt(draft, imageUrl !== savedImage)
  const mayEdit = !original || actions.includes('EDIT')
  const ready = isValid && !image.uploading && mayEdit
  const missingCorrect = filled && draft.correct === undefined
  const text = draft.texts[language]
  const answers = draft.answers[language]

  /** Une écriture du plan, par son action. */
  const perform = (operation: QuestionOperation, id: string | undefined): Promise<unknown> => {
    switch (operation.kind) {
      case 'create':
        return createQuestion.mutateAsync({ path: { topicId }, body: operation.request })
      case 'content':
        return updateContent.mutateAsync({ path: { questionId: id ?? '', language: operation.language }, body: operation.request })
      case 'correctAnswer':
        return updateCorrectAnswer.mutateAsync({ path: { questionId: id ?? '' }, body: { correctAnswer: operation.correctAnswer } })
      case 'imageUrl':
        return operation.imageUrl === null
          ? clearImage.mutateAsync({ path: { questionId: id ?? '' } })
          : updateImage.mutateAsync({ path: { questionId: id ?? '' }, body: { url: operation.imageUrl } })
    }
  }

  const onSave = form.handleSubmit((values) => {
    const operations = buildQuestionPlan(original, values)
    if (operations.length === 0 && !resolveReports) return close()
    save.run(async () => {
      for (const operation of operations) await perform(operation, questionId)
      if (resolveReports && questionId) await closeReports.mutateAsync({ path: { questionId }, body: { outcome: 'RESOLVED', note: null } })
    }, close)
  })

  const confirmArchive = (id: string) =>
    showDialog({
      sheet: true,
      icon: ArchiveIcon,
      title: t('workshop.archiveTitle'),
      message: t('workshop.archiveText'),
      actions: [
        {
          label: t('workshop.archive'),
          variant: 'filled',
          onClick: () => {
            lifecycle.run(() => archiveQuestion.mutateAsync({ path: { questionId: id }, body: { note: null } }))
            close()
          },
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })
  const confirmDelete = (id: string) =>
    showDialog({
      sheet: true,
      tone: 'danger',
      icon: TrashIcon,
      title: t('workshop.deleteQuestionTitle'),
      message: t('workshop.deleteQuestionText'),
      actions: [
        {
          label: t('workshop.delete'),
          variant: 'filled',
          tone: 'destructive',
          onClick: () => {
            remove.run(() => deleteQuestion.mutateAsync({ path: { questionId: id } }))
            close()
          },
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <Screen
      header={
        <MobileTopBar
          variant="modal"
          title={t('workshop.question')}
          cancel={t('common.cancel')}
          confirm={t('settings.save')}
          confirmLoading={save.pending}
          confirmDisabled={!ready || save.pending}
          onCancel={close}
          onConfirm={() => void onSave()}
        />
      }
    >
      <div className="grid gap-4 px-4 pt-2 pb-8">
        <ImagePicker
          image={draft.imageUrl}
          hint={image.progressHint ?? t('workshop.imageHint')}
          progress={image.progress}
          onPick={image.pick}
          onRemove={() => {
            form.setValue('imageUrl', undefined, validate)
            form.setValue('alt', { fr: '', en: '' }, validate)
          }}
        />
        {image.field}
        <div className="grid gap-2">
          <Segmented
            label={t('workshop.language')}
            options={[
              { value: 'fr', label: 'Français' },
              { value: 'en', label: 'English' },
            ]}
            value={language}
            onChange={setLanguage}
          />
          <span className={cn('jo-type-caption text-pretty', english === 'partial' ? 'text-jo-wrong' : 'text-jo-muted')}>
            {english === 'partial' ? t('workshop.englishPartial') : t('workshop.englishStatus', { status: t(english === 'complete' ? 'workshop.englishComplete' : 'workshop.englishNone') })}
          </span>
        </div>
        <Field
          key={language}
          label={t(language === 'fr' ? 'workshop.question' : 'workshop.questionEnglish')}
          placeholder={language === 'fr' ? t('workshop.questionPlaceholder') : 'Ask your question'}
          hint={language === 'en' ? t('workshop.inFrench', { text: draft.texts.fr.trim() || '—' }) : undefined}
          multiline
          value={text}
          maxLength={MAX_QUESTION}
          counter={`${text.length} / ${MAX_QUESTION}`}
          onChange={(event) => form.setValue(`texts.${language}`, event.target.value, validate)}
        />
        {draft.imageUrl && (
          <Field
            key={`alt-${language}`}
            label={t(language === 'fr' ? 'workshop.alt' : 'workshop.altEnglish')}
            placeholder={language === 'fr' ? t('workshop.altPlaceholder') : 'What the image shows'}
            hint={language === 'fr' ? t('workshop.altHint') : t('workshop.inFrench', { text: draft.alt.fr.trim() || '—' })}
            error={language === 'fr' && altMissing && filled ? t('workshop.altMissing') : undefined}
            value={draft.alt[language]}
            maxLength={MAX_ALT}
            counter={`${draft.alt[language].length} / ${MAX_ALT}`}
            onChange={(event) => form.setValue(`alt.${language}`, event.target.value, validate)}
          />
        )}
        <section className="grid gap-3">
          <SectionHeader title={t(language === 'fr' ? 'workshop.answers' : 'workshop.answersEnglish')} subtitle={t('workshop.answersHint')} />
          <RadioGroup label={t('workshop.correctAnswer')} className={CARD}>
            {answers.map((answer, index) => (
              <AnswerEditorRow
                key={`${language}-${index}`}
                index={index + 1}
                value={answer}
                maxLength={MAX_ANSWER}
                placeholder={language === 'en' ? draft.answers.fr[index]?.trim() || undefined : undefined}
                correct={draft.correct === index}
                onChange={(value) => form.setValue(`answers.${language}.${index}`, value, validate)}
                onMarkCorrect={() => form.setValue('correct', index, validate)}
                last={index === answers.length - 1}
              />
            ))}
          </RadioGroup>
          {missingCorrect && <span className="jo-type-caption text-jo-wrong">{t('workshop.correctMissing')}</span>}
        </section>
        {original?.rejectionReason && <Notice tone="error" title={t('workshop.statusRejected')} message={original.rejectionReason} />}
        {original?.frozen && quota && <FrozenNotice quota={quota} />}
        {writer && <Notice tone="info" title={t('workshop.validation')} message={t('workshop.validationText')} />}
        {questionId && (actions.includes('ARCHIVE') || actions.includes('RESTORE') || actions.includes('DELETE')) && (
          // Cycle de vie, à l'écart de l'enregistrement ; archiver et supprimer passent toujours par une confirmation.
          <section className="grid gap-3 pt-2">
            <SectionHeader title={t('workshop.manage')} subtitle={actions.includes('ARCHIVE') ? t('workshop.manageHint') : undefined} />
            <div className={CARD}>
              {actions.includes('ARCHIVE') && <ListRow icon={ArchiveIcon} label={t('workshop.archiveQuestion')} control="chevron" onClick={() => confirmArchive(questionId)} last={!actions.includes('DELETE')} />}
              {actions.includes('RESTORE') && (
                <ListRow
                  icon={ArrowCounterClockwiseIcon}
                  label={t('workshop.restoreQuestion')}
                  control="chevron"
                  onClick={() => {
                    lifecycle.run(() => restoreQuestion.mutateAsync({ path: { questionId } }))
                    close()
                  }}
                  last={!actions.includes('DELETE')}
                />
              )}
              {actions.includes('DELETE') && <ListRow icon={TrashIcon} label={t('workshop.deleteQuestion')} destructive control="none" onClick={() => confirmDelete(questionId)} last />}
            </div>
          </section>
        )}
      </div>
    </Screen>
  )
}
