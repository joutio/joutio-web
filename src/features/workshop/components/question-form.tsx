import { zodResolver } from '@hookform/resolvers/zod'
import type { Language } from '@joutio/client/core/types'
import { frenchFilled, MAX_ALT, MAX_ANSWER, MAX_QUESTION, missingAlt, questionDraftSchema, translationStatus, type QuestionDraft } from '@joutio/client/workshop'
import { useState, type ReactNode } from 'react'
import { useForm, useFormState, useWatch } from 'react-hook-form'
import { useT } from '@/lib/i18n'
import { AnswerEditorRow, cn, Field, ImagePicker, RadioGroup, SectionHeader } from '@/ui'
import { useImageUpload } from '../hooks/use-image-upload'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/**
 * La saisie d'une question (`creation.md` § 2), enregistrée ou non : image facultative, onglets Français / English, puis
 * la question, la description de l'image et les quatre réponses de la langue choisie ; « Juste » sur la bonne, commune
 * aux deux langues. `savedImage` : l'image déjà enregistrée ; une autre exige sa description. `after` : ce que l'écran
 * ajoute sous les réponses.
 */
export function useQuestionForm({ initial, savedImage, after }: { initial: QuestionDraft; savedImage?: string; after?: ReactNode }) {
  const t = useT()
  const form = useForm<QuestionDraft>({ resolver: zodResolver(questionDraftSchema(savedImage)), mode: 'onChange', defaultValues: initial })
  const { isValid } = useFormState({ control: form.control })
  const [texts, answersByLanguage, correct, imageUrl, alt] = useWatch({ control: form.control, name: ['texts', 'answers', 'correct', 'imageUrl', 'alt'] })
  const draft: QuestionDraft = { texts, answers: answersByLanguage, correct, imageUrl, alt }
  const validate = { shouldValidate: true }
  const [language, setLanguage] = useState<Language>('fr')
  const image = useImageUpload((url) => form.setValue('imageUrl', url, validate))
  const english = translationStatus(draft)
  const filled = frenchFilled(draft)
  const altMissing = missingAlt(draft, imageUrl !== savedImage)
  const missingCorrect = filled && draft.correct === undefined

  /** Les champs d'une langue ; la bonne réponse et l'image sont communes aux deux pages. */
  const fields = (code: Language) => {
    const text = draft.texts[code]
    const answers = draft.answers[code]
    return (
      <>
        <span className={cn('jo-type-caption text-pretty', english === 'partial' ? 'text-jo-wrong' : 'text-jo-muted')}>
            {english === 'partial' ? t('workshop.englishPartial') : t('workshop.englishStatus', { status: t(english === 'complete' ? 'workshop.englishComplete' : 'workshop.englishNone') })}
          </span>
        <Field
          label={t(code === 'fr' ? 'workshop.questionFr' : 'workshop.questionEn')}
          placeholder={t(code === 'fr' ? 'workshop.questionPlaceholderFr' : 'workshop.questionPlaceholderEn')}
          hint={code === 'en' ? t('workshop.inFrench', { text: draft.texts.fr.trim() || '—' }) : undefined}
          multiline
          value={text}
          maxLength={MAX_QUESTION}
          counter={`${text.length} / ${MAX_QUESTION}`}
          onChange={(event) => form.setValue(`texts.${code}`, event.target.value, validate)}
        />
        {draft.imageUrl && (
          <Field
            label={t(code === 'fr' ? 'workshop.altFr' : 'workshop.altEn')}
            placeholder={t(code === 'fr' ? 'workshop.altPlaceholderFr' : 'workshop.altPlaceholderEn')}
            hint={code === 'fr' ? t('workshop.altHint') : t('workshop.inFrench', { text: draft.alt.fr.trim() || '—' })}
            error={altMissing && filled ? t('workshop.altMissing') : undefined}
            value={draft.alt[code]}
            maxLength={MAX_ALT}
            counter={`${draft.alt[code].length} / ${MAX_ALT}`}
            onChange={(event) => form.setValue(`alt.${code}`, event.target.value, validate)}
          />
        )}
        <section className="grid gap-3">
          <SectionHeader title={t(code === 'fr' ? 'workshop.answersFr' : 'workshop.answersEn')} subtitle={t('workshop.answersHint')} />
          <RadioGroup label={t('workshop.correctAnswer')} className={CARD}>
            {answers.map((answer, index) => (
              <AnswerEditorRow
                key={`${code}-${index}`}
                index={index + 1}
                label={t(code === 'fr' ? 'workshop.answerFr' : 'workshop.answerEn', { index: index + 1 })}
                correctLabel={t(code === 'fr' ? 'workshop.answerCorrectFr' : 'workshop.answerCorrectEn', { index: index + 1 })}
                value={answer}
                maxLength={MAX_ANSWER}
                placeholder={code === 'en' ? draft.answers.fr[index]?.trim() || undefined : undefined}
                correct={draft.correct === index}
                onChange={(value) => form.setValue(`answers.${code}.${index}`, value, validate)}
                onMarkCorrect={() => form.setValue('correct', index, validate)}
                last={index === answers.length - 1}
              />
            ))}
          </RadioGroup>
          {missingCorrect && <span className="jo-type-caption text-jo-wrong">{t('workshop.correctMissing')}</span>}
        </section>
        {after}
      </>
    )
  }

  return {
    handleSubmit: form.handleSubmit,
    ready: isValid && !image.uploading,
    overlay: image.field,
    tabs: {
      label: t('workshop.language'),
      value: language,
      onChange: setLanguage,
      header: (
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
      ),
      pages: [
        { value: 'fr' as const, label: 'Français', content: fields('fr') },
        { value: 'en' as const, label: 'English', content: fields('en') },
      ],
    },
  }
}
