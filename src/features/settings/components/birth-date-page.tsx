import { birthDateIssue, BIRTH_DATE_PROBLEMS, isoDay, MIN_AGE, useSettingsScreen, useUpdateBirthDate } from '@joutio/client/account'
import { useState } from 'react'
import { isApiError } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { Button, Field, FormScreen } from '@/ui'

/**
 * Date de naissance (`editer-profil.md` § 5), modifiable dans Réglages › Compte seulement, sur son écran : champ `date`
 * (sélecteur du navigateur), 15 ans minimum, privée. Valider enregistre et revient.
 */
export function BirthDatePage() {
  const t = useT()
  const back = useBack(ROUTES.settingsPage('account'))
  const value = useSettingsScreen().data?.birthDate
  const save = useUpdateBirthDate()
  // Brouillon `null` : la valeur enregistrée.
  const [edited, setEdited] = useState<string | null>(null)
  const draft = edited ?? value ?? ''
  const today = isoDay(new Date())
  const issue = draft === '' ? null : birthDateIssue(draft, today)

  const submit = () =>
    save.mutate({ body: { birthDate: draft } }, {
      onSuccess: () => {
        toast.success(t('account.birthDateSaved'))
        back()
      },
      onError: (error) =>
        toast.error(t(isApiError(error) && error.type === BIRTH_DATE_PROBLEMS.underage ? 'account.underage' : 'settings.saveError', { age: MIN_AGE })),
    })

  return (
    <FormScreen
      title={t('account.birthDate')}
      back={t('settings.account')}
      onBack={back}
      footer={
        <Button full size="L" disabled={draft === '' || issue !== null || draft === value} loading={save.isPending || save.isSuccess} onClick={submit}>
          {t('account.validate')}
        </Button>
      }
    >
      <Field
        type="date"
        label={t('account.birthDate')}
        value={draft}
        max={today}
        error={issue ? t(issue === 'underage' ? 'account.underage' : 'account.birthDateInvalid', { age: MIN_AGE }) : undefined}
        hint={issue ? undefined : t('account.birthDatePrivate')}
        onChange={(event) => setEdited(event.target.value)}
      />
    </FormScreen>
  )
}
