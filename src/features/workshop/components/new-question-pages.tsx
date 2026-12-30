import { useSessionScreen } from '@joutio/client/account'
import { emptyDraft, translationStatus, useNewTopic, workshopTopicName, type NewTopicQuestion } from '@joutio/client/workshop'
import { ListChecksIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, EmptyState, FloatingButton, FormScreen, ListRow, Screen } from '@/ui'
import { useCreationQuota } from '../hooks/use-workshop'
import { questionsLabel } from '../lib/labels'
import { useQuestionForm } from './question-form'

/** Les questions d'un sujet pas encore enregistré. */
export function NewQuestionsPage() {
  const t = useT()
  const navigate = useNavigate()
  const language = useLanguageStore((state) => state.language)
  const back = useBack(ROUTES.newTopic)
  const names = useNewTopic((state) => state.names)
  const questions = useNewTopic((state) => state.questions)
  const quota = useCreationQuota()
  const staff = useSessionScreen().data?.staff ?? false
  // Au-delà du plafond, le serveur refuserait tout l'enregistrement ; le staff n'en a pas.
  const full = !staff && quota !== undefined && questions.length >= quota.maxQuestionsPerTopic
  return (
    <Screen
      back={t('workshop.topic')}
      title={t('workshop.questions')}
      subtitle={workshopTopicName(names, language, t)}
      onBack={back}
      floating={
        <FloatingButton icon={PlusIcon} disabled={full} onClick={() => void navigate(ROUTES.newTopicQuestion())}>
          {t('workshop.addQuestion')}
        </FloatingButton>
      }
    >
      <div className="grid gap-3 px-4 pt-1 pb-8">
        {questions.length === 0 ? (
          <EmptyState icon={ListChecksIcon} title={t('workshop.noQuestion')} description={quota ? t('workshop.noQuestionText', { min: quota.minimumPlayableQuestions }) : undefined} />
        ) : (
          <>
            <span className="jo-type-callout text-jo-muted">{questionsLabel(t, questions.length)}</span>
            <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
              {questions.map(({ key, draft }, index) => (
                <ListRow
                  key={key}
                  label={draft.texts.fr}
                  sub={t(translationStatus(draft) === 'complete' ? 'workshop.translatedLower' : 'workshop.untranslatedLower')}
                  control="chevron"
                  onClick={() => void navigate(ROUTES.newTopicQuestion(key))}
                  last={index === questions.length - 1}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </Screen>
  )
}

export function NewQuestionEditorPage() {
  const { questionKey = 'new' } = useParams()
  const [question] = useState(() => useNewTopic.getState().questions.find((it) => it.key === questionKey))
  // La saisie ne survit pas à un rechargement : la question demandée n'existe plus.
  if (questionKey !== 'new' && !question) return <Navigate to={ROUTES.newTopicQuestions} replace />
  return <NewQuestionForm question={question} />
}

function NewQuestionForm({ question }: { question?: NewTopicQuestion }) {
  const t = useT()
  const close = useBack(ROUTES.newTopicQuestions)
  const save = useNewTopic((state) => state.saveQuestion)
  const remove = useNewTopic((state) => state.removeQuestion)

  const confirmDelete = (key: string) =>
    showDialog({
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
            remove(key)
            close()
          },
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  const { handleSubmit, ready, overlay, tabs } = useQuestionForm({
    initial: question?.draft ?? emptyDraft(),
    after: question && (
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        <ListRow icon={TrashIcon} label={t('workshop.deleteQuestion')} destructive control="none" onClick={() => confirmDelete(question.key)} last />
      </div>
    ),
  })
  const onSave = handleSubmit((draft) => {
    save(draft, question?.key)
    close()
  })

  return (
    <FormScreen
      title={t('workshop.question')}
      back={t('workshop.questions')}
      onBack={close}
      footer={
        <Button full size="L" disabled={!ready} onClick={() => void onSave()}>
          {t('settings.save')}
        </Button>
      }
      overlay={overlay}
      tabs={tabs}
    />
  )
}
