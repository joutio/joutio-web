import { useT } from '@/lib/i18n'
import { useLogout } from '@/shared/use-logout'
import { Button, Notice, Screen } from '@/ui'
import { errorText } from './error'

/** `GET /api/me` a échoué au démarrage : réessayer, ou se déconnecter (session incohérente après un reset). */
export function BootError({ error, onRetry, retrying = false }: { error: unknown; onRetry: () => void; retrying?: boolean }) {
  const t = useT()
  const logout = useLogout()
  return (
    <Screen>
      <div className="flex min-h-full flex-col justify-center gap-4 px-4 pt-8 pb-6">
        <Notice tone="error" title={t('boot.title')} message={errorText(error)} />
        <Button full loading={retrying} onClick={onRetry}>
          {t('common.retry')}
        </Button>
        <Button
          full
          variant="plain"
          tone="neutral"
          loading={logout.isPending || logout.isSuccess}
          onClick={() => logout.mutate()}
        >
          {t('onboarding.ended.logout')}
        </Button>
      </div>
    </Screen>
  )
}
