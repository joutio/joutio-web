import { useMarkTopicOfficial, useReopenTopic, useUnmarkTopicOfficial, type TopicAction } from '@joutio/client/workshop'
import { FlagIcon, LockSimpleIcon, LockSimpleOpenIcon, SealCheckIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { ListRow, SectionHeader } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'

/** Mon sujet, section Staff (`creation.md`) : signalements du sujet, badge Officiel, fermer ou rouvrir. Une ligne par action servie, rien sans elles. */
export function StaffSection({ topicId, actions, notices }: { topicId: string; actions: readonly TopicAction[]; /** Signalements du sujet qui attendent une décision. */ notices: number | null }) {
  const t = useT()
  const navigate = useNavigate()
  const markOfficial = useMarkTopicOfficial()
  const unmarkOfficial = useUnmarkTopicOfficial()
  const reopenTopic = useReopenTopic()
  const mark = useWorkshopCommand({ success: 'workshop.markedOfficial', error: 'workshop.officialError' })
  const unmark = useWorkshopCommand({ success: 'workshop.unmarkedOfficial', error: 'workshop.officialError' })
  const reopen = useWorkshopCommand({ success: 'workshop.reopened', error: 'workshop.reopenError' })
  const path = { topicId }
  const official = actions.includes('UNMARK_OFFICIAL')
  const closed = actions.includes('REOPEN')
  if (!official && !actions.includes('MARK_OFFICIAL')) return null

  const confirmOfficial = () =>
    showDialog({
      icon: SealCheckIcon,
      title: t(official ? 'workshop.unmarkOfficialTitle' : 'workshop.markOfficialTitle'),
      message: t(official ? 'workshop.unmarkOfficialText' : 'workshop.markOfficialText'),
      actions: [
        {
          label: t(official ? 'workshop.unmarkOfficialConfirm' : 'workshop.markOfficial'),
          variant: 'filled',
          onClick: () => (official ? unmark.run(() => unmarkOfficial.mutateAsync({ path })) : mark.run(() => markOfficial.mutateAsync({ path }))),
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })
  const confirmReopen = () =>
    showDialog({
      icon: LockSimpleOpenIcon,
      title: t('workshop.reopenTitle'),
      message: t('workshop.reopenText'),
      actions: [
        { label: t('workshop.reopenConfirm'), variant: 'filled', onClick: () => reopen.run(() => reopenTopic.mutateAsync({ path })) },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <section className="grid gap-3">
      <SectionHeader title={t('workshop.staff')} />
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        {notices !== null && <ListRow icon={FlagIcon} label={t('workshop.topicReports')} control="chevron" reports={notices} onClick={() => void navigate(ROUTES.moderationNotices(topicId))} />}
        <ListRow
          icon={SealCheckIcon}
          label={t(official ? 'workshop.unmarkOfficial' : 'workshop.markOfficial')}
          control="none"
          loading={mark.pending || unmark.pending}
          onClick={confirmOfficial}
        />
        {closed ? (
          <ListRow icon={LockSimpleOpenIcon} label={t('workshop.reopen')} control="none" loading={reopen.pending} onClick={confirmReopen} last />
        ) : (
          <ListRow
            icon={LockSimpleIcon}
            label={t('workshop.closeTopic')}
            control="chevron"
            destructive
            onClick={() => void navigate(ROUTES.topicClosure(topicId))}
            last
          />
        )}
      </div>
    </section>
  )
}
