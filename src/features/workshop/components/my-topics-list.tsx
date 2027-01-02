import { contentOfPages } from '@joutio/client/core'
import { useWorkshopScreen, type CreationQuotaItem, type WorkshopTopicItem } from '@joutio/client/workshop'
import { PencilSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, FeedFooter, SectionHeader, Skeleton, TopicRow } from '@/ui'
import { FrozenNotice } from './frozen-notice'
import { errorText } from '@/shared/error'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/** Un sujet rédigé dit d'abord qui l'a créé : ce n'est pas celui du lecteur. */
const topicSub = (item: WorkshopTopicItem, quota: CreationQuotaItem, t: ReturnType<typeof useT>) =>
  item.role === 'WRITER' && item.creatorPseudonym ? `${t('workshop.byCreator', { name: item.creatorPseudonym })} · ${progressSub(item, quota, t)}` : progressSub(item, quota, t)

const progressSub = (item: WorkshopTopicItem, quota: CreationQuotaItem, t: ReturnType<typeof useT>) =>
  item.status === 'DRAFT'
    ? t('workshop.draftSub', { count: item.questions, min: quota.minimumPlayableQuestions })
    : t(item.questions > 1 ? 'workshop.publishedSubMany' : 'workshop.publishedSubOne', { count: item.questions })

/**
 * Mes sujets (`design/specs/screens/creation.md`, lab `/screens/creation?view=compact`) : onglet **Création** de
 * l'Accueil (2026-11-13, remplace l'entrée par Réglages). « À traiter » (`todo` de
 * l'écran, avec une pastille), puis les sujets gérés (créateur ou administrateur) et ceux du rédacteur, en pages. Les plafonds sont jugés par le serveur : un refus ouvre la feuille
 * Premium. Un sujet s'ouvre sur Mon sujet, brouillon ou publié.
 */
export function MyTopicsList() {
  const t = useT()
  const navigate = useNavigate()
  const workshop = useWorkshopScreen()
  const first = workshop.data?.pages[0]
  const topics = useMemo(() => contentOfPages(workshop.data?.pages, (page) => page.topics), [workshop.data])

  const rows = (items: readonly WorkshopTopicItem[], quota: CreationQuotaItem) => (
    <div className={CARD}>
      {items.map((item, index) => (
        <TopicRow
          key={item.topic.topicId}
          title={item.topic.name}
          official={item.topic.official}
          category={item.topic.category}
          pictogram={item.topic.pictogramUrl ?? undefined}
          image={item.topic.bannerUrl ?? undefined}
          sub={topicSub(item, quota, t)}
          badge={item.todo || undefined}
          onClick={() => void navigate(ROUTES.myTopic(item.topic.topicId))}
          last={index === items.length - 1}
        />
      ))}
    </div>
  )

  const content = () => {
    if (workshop.isPending)
      return (
        <div className="grid gap-2 px-4" aria-label={t('common.loading')}>
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} shape="row" className="h-16" />
          ))}
        </div>
      )
    if (!first)
      return (
        <EmptyState
          className="pt-8"
          icon={WarningCircleIcon}
          title={t('workshop.topicsError')}
          description={errorText(workshop.error)}
          action={
            <Button loading={workshop.isRefetching} onClick={() => void workshop.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    const { quota } = first
    if (topics.length === 0 && first.todo.length === 0)
      return (
        <EmptyState
          className="pt-8"
          icon={PencilSimpleIcon}
          title={t('workshop.emptyTitle')}
          description={t('workshop.emptyText', { min: quota.minimumPlayableQuestions })}
        />
      )
    const waiting = new Set(first.todo.map((item) => item.topic.topicId))
    const others = topics.filter((item) => !waiting.has(item.topic.topicId))
    // Le serveur sert d'abord les sujets gérés : une page suivante ne remonte pas dans la première section.
    const managed = others.filter((item) => item.role !== 'WRITER')
    const written = others.filter((item) => item.role === 'WRITER')
    return (
      <div className="grid gap-6 px-4">
        {quota.frozen && <FrozenNotice quota={quota} />}
        {first.todo.length > 0 && (
          <section className="grid gap-3">
            <SectionHeader title={t('workshop.todo')} />
            {rows(first.todo, quota)}
          </section>
        )}
        {managed.length > 0 && (
          <section className="grid gap-3">
            <SectionHeader title={t('workshop.managedTopics')} />
            {rows(managed, quota)}
          </section>
        )}
        {written.length > 0 && (
          <section className="grid gap-3">
            <SectionHeader title={t('workshop.writtenTopics')} />
            {rows(written, quota)}
          </section>
        )}
        <FeedFooter {...feedFooterProps(workshop, (page) => page.topics)} endLabel={t('profile.topicsEnd')} />
      </div>
    )
  }

  return content()
}
