import {
  noticeAddress,
  noticeCategoryLabel,
  noticeDecisionLabel,
  noticeLink,
  noticeReceived,
  notifierQualityLabel,
  staffDay,
  useContentNoticeScreen,
  type ContentNoticeScreen,
} from '@joutio/client/moderation'
import { ArrowSquareOutIcon, EnvelopeSimpleIcon, GavelIcon, LinkSimpleIcon, UserIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Avatar, Button, EmptyState, ListRow, Pill, Screen, SectionHeader, Skeleton, TopicRow } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/** La décision prise, ou la ligne qui ouvre l'écran où la prendre. */
function Decision({ notice, topicId }: { notice: ContentNoticeScreen; topicId?: string }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const { noticeId, decision, decisionReason, decidedAt, actions } = notice
  if (!decision && !actions.includes('DECIDE')) return null
  return (
    <section className="grid gap-3">
      <SectionHeader title={t('moderation.decision')} />
      {decision ? (
        <div className={`${CARD} grid justify-items-start gap-2 p-4`}>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={decision === 'REJECTED' ? 'neutral' : 'wrong'}>{noticeDecisionLabel(decision, t)}</Pill>
            {decidedAt && <span className="jo-type-caption text-jo-muted">{staffDay(decidedAt, t, language)}</span>}
          </div>
          <p className="jo-type-body m-0 text-pretty wrap-anywhere">{decisionReason}</p>
        </div>
      ) : (
        <div className={CARD}>
          <ListRow icon={GavelIcon} label={t('moderation.decide')} onClick={() => void navigate(ROUTES.moderationNoticeDecision(noticeId, topicId))} last />
        </div>
      )}
    </section>
  )
}

function NoticeFile({ notice, topicId }: { notice: ContentNoticeScreen; topicId?: string }) {
  const t = useT()
  const navigate = useNavigate()
  const identity = usePlayerIdentity()
  const { topic, contentUrl, description, rightsEvidence, notifierName, notifierEmail, notifierQuality, reporter } = notice
  const src = usePlayerAvatar(reporter ?? undefined)
  const link = noticeLink(contentUrl)
  return (
    <div className="grid gap-8 px-4 pt-2 pb-8">
      <Decision notice={notice} topicId={topicId} />
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.noticeTarget')} />
        {/* Ouvert depuis Mon sujet, il ne se rappelle pas lui-même. */}
        {topic && topic.topicId !== topicId && (
          <div className={CARD}>
            <TopicRow
              title={topic.name}
              category={topic.category}
              pictogram={topic.pictogramUrl ?? undefined}
              image={topic.bannerUrl ?? undefined}
              official={topic.official}
              sub={t('moderation.openTopic')}
              onClick={() => void navigate(ROUTES.myTopic(topic.topicId))}
              last
            />
          </div>
        )}
        {!topic && (
          <div className={CARD}>
            {link ? (
              <ListRow icon={ArrowSquareOutIcon} label={noticeAddress(link)} sub={t('moderation.opensBrowser')} onClick={() => window.open(link, '_blank', 'noopener,noreferrer')} last />
            ) : (
              <ListRow icon={LinkSimpleIcon} label={contentUrl} control="none" last />
            )}
          </div>
        )}
        <div className={`${CARD} grid gap-3 p-4`}>
          <p className="jo-type-body m-0 text-pretty whitespace-pre-line wrap-anywhere">{description}</p>
          {rightsEvidence && (
            <div className="grid gap-1">
              <strong className="jo-type-caption font-semibold text-jo-muted">{t('moderation.noticeEvidence')}</strong>
              <p className="jo-type-callout m-0 text-pretty whitespace-pre-line wrap-anywhere">{rightsEvidence}</p>
            </div>
          )}
        </div>
      </section>
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.noticeBy')} />
        <div className={CARD}>
          <ListRow icon={UserIcon} label={notifierName} sub={notifierQualityLabel(notifierQuality, t)} control="none" />
          <ListRow icon={EnvelopeSimpleIcon} label={t('moderation.noticeReply')} sub={notifierEmail} onClick={() => window.location.assign(`mailto:${encodeURIComponent(notifierEmail)}`)} last={!reporter} />
          {reporter && (
            <ListRow leading={<Avatar name={reporter.pseudonym} src={src} size="sm" decorative />} label={t('moderation.seeProfile')} onClick={identity.open(reporter.playerId)} last />
          )}
        </div>
      </section>
    </div>
  )
}

/**
 * Un contenu signalé comme illicite (`moderation.md` § 6) : le motif en titre, la décision à prendre ou prise, ce qu'il vise, qui le
 * signale. Ouvert depuis Mon sujet, l'adresse garde son sujet (`?topic=`).
 */
export function ContentNoticePage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { noticeId = '' } = useParams()
  const topicId = useSearchParams()[0].get('topic') ?? undefined
  const fromNotifications = (useLocation().state as { from?: string } | null)?.from === 'notifications'
  const back = useBack(ROUTES.moderationNotices(topicId))
  const { data, isError, error, isRefetching, refetch } = useContentNoticeScreen(noticeId)
  return (
    <Screen
      back={t(fromNotifications ? 'home.notifications' : topicId ? 'workshop.reports' : 'moderation.notices')}
      title={data ? noticeCategoryLabel(data.category, t) : t('moderation.notice')}
      subtitle={data && noticeReceived(data, t, language)}
      onBack={back}
    >
      {data ? (
        <NoticeFile notice={data} topicId={topicId} />
      ) : isError ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.noticeError')}
          description={errorText(error)}
          action={
            <Button loading={isRefetching} onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 px-4 pt-2 pb-8" aria-label={t('common.loading')}>
          <Skeleton shape="card" />
          <Skeleton shape="card" />
        </div>
      )}
    </Screen>
  )
}
