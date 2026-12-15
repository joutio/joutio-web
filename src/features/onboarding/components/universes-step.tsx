import { useEffect } from 'react'
import { useT } from '@/lib/i18n'
import { trackEvent } from '@/lib/telemetry'
import { Button, CategoryTile, Notice, tokens, type CategoryCode } from '@/ui'
import { useUpdateInterests } from '@joutio/client/me'
import { useCompleteOnboarding } from '@joutio/client/onboarding'
import { MAX_UNIVERSES, useOnboardingStore } from '../onboarding-store'
import { Steps } from './steps'
import { selectUserId, useSessionStore } from '@/lib/session'

const UNIVERSES = Object.keys(tokens.category) as CategoryCode[]

/** Univers : 1 à 3 choix ; au 3e, les autres se désactivent. « Passer » termine l'onboarding sans premier thème. */
export function UniversesStep() {
  const t = useT()
  const selected = useOnboardingStore((state) => state.universes)
  const setUniverses = useOnboardingStore((state) => state.setUniverses)
  const go = useOnboardingStore((state) => state.go)
  const userId = useSessionStore(selectUserId) ?? ''
  const save = useUpdateInterests(userId)
  const complete = useCompleteOnboarding(userId)
  const full = selected.length === MAX_UNIVERSES

  useEffect(() => trackEvent('onboarding_started'), [])

  return (
    <Steps
      index={0}
      action={
        <Button
          variant="plain"
          tone="neutral"
          disabled={save.isPending || complete.isPending}
          onClick={() => complete.mutate(undefined, { onSuccess: () => trackEvent('onboarding_skipped') })}
        >
          {t('onboarding.universes.skip')}
        </Button>
      }
      footer={
        <div className="grid gap-2">
          {save.isError && <Notice tone="error" title={t('onboarding.universes.saveError')} message={t('common.checkConnection')} />}
          {complete.isError && <Notice tone="error" title={t('onboarding.first.completeError')} message={t('common.checkConnection')} />}
          <Button
            full
            disabled={selected.length === 0 || complete.isPending}
            loading={save.isPending}
            onClick={() => save.mutate({ interests: selected }, { onSuccess: () => go('first') })}
          >
            {selected.length > 0 ? t('onboarding.universes.count', { count: selected.length, max: MAX_UNIVERSES }) : t('onboarding.universes.continue')}
          </Button>
        </div>
      }
    >
      <div className="grid gap-2">
        <h1 className="jo-type-title-1 m-0 text-balance">{t('onboarding.universes.title')}</h1>
        <p className="jo-type-body m-0 text-pretty text-jo-muted">{t('onboarding.universes.subtitle')}</p>
      </div>
      <div role="group" aria-label={t('onboarding.universes.grid', { count: selected.length, max: MAX_UNIVERSES })} className="grid grid-cols-3 gap-2">
        {UNIVERSES.map((category) => {
          const on = selected.includes(category)
          return (
            <CategoryTile
              key={category}
              category={category}
              selected={on}
              disabled={full && !on}
              onToggle={() => setUniverses(on ? selected.filter((item) => item !== category) : [...selected, category])}
            />
          )
        })}
      </div>
    </Steps>
  )
}
