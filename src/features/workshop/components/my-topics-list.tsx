import { zodResolver } from '@hookform/resolvers/zod'
import { contentOfPages } from '@joutio/client/core'
import { createTopicSchema, MAX_NAME, useCreateTopic, useWorkshopScreen, type CreationQuotaItem, type WorkshopTopicItem } from '@joutio/client/workshop'
import { PencilSimpleIcon, PlusIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, FeedFooter, Field, ListRow, MobileSheet, Notice, SectionHeader, Skeleton, TopicRow, tokens, type CategoryCode } from '@/ui'
import { useSameNameTopic, useWorkshopCommand } from '../hooks/use-workshop'
import { FrozenNotice } from './frozen-notice'
import { UniverseSheet } from './workshop-sheets'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/** Nouveau sujet : le nom et l'univers suffisent, le reste se règle sur la page du sujet. */
function CreateTopicSheet({ open, busy, onClose, onCreate }: { open: boolean; busy: boolean; onClose: () => void; onCreate: (topic: { name: string; category: CategoryCode }) => void }) {
  const t = useT()
  // Le nom se valide ; l'univers, choisi dans sa feuille, est toujours un code valide.
  const form = useForm({ resolver: zodResolver(createTopicSchema.pick({ name: true })), mode: 'onChange', defaultValues: { name: '' } })
  const name = useWatch({ control: form.control, name: 'name' })
  const [category, setCategory] = useState<CategoryCode>('GENERAL')
  const [universeOpen, setUniverseOpen] = useState(false)
  const sameName = useSameNameTopic(name)
  const navigate = useNavigate()
  return (
    <>
      <MobileSheet
        open={open}
        onClose={onClose}
        title={t('workshop.newTopic')}
        footer={
          <Button full size="L" loading={busy} disabled={!form.formState.isValid} onClick={() => void form.handleSubmit((values) => onCreate({ name: values.name, category }))()}>
            {t('workshop.createDraft')}
          </Button>
        }
      >
        <div className="grid gap-4">
          <Controller
            control={form.control}
            name="name"
            render={({ field }) => (
              <Field label={t('workshop.name')} placeholder={t('workshop.namePlaceholder')} value={field.value} maxLength={MAX_NAME} counter={`${field.value.length} / ${MAX_NAME}`} onChange={(event) => field.onChange(event.target.value)} />
            )}
          />
          {sameName && (
            <Notice
              tone="warning"
              title={t('workshop.duplicateName')}
              action={{ label: t('workshop.duplicateNameOpen'), onClick: () => void navigate(ROUTES.topic(sameName.topicId)) }}
              message={sameName.name}
            />
          )}
          <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
            <ListRow label={t('workshop.universe')} control="chevron" value={tokens.category[category].label} onClick={() => setUniverseOpen(true)} last />
          </div>
          <p className="jo-type-caption m-0 text-pretty text-jo-muted">{t('workshop.newTopicText')}</p>
        </div>
      </MobileSheet>
      <UniverseSheet open={open && universeOpen} value={category} onClose={() => setUniverseOpen(false)} onChange={setCategory} />
    </>
  )
}

const topicSub = (item: WorkshopTopicItem, quota: CreationQuotaItem, t: ReturnType<typeof useT>) =>
  item.status === 'DRAFT'
    ? t('workshop.draftSub', { count: item.questions, min: quota.minimumPlayableQuestions })
    : t(item.questions > 1 ? 'workshop.publishedSubMany' : 'workshop.publishedSubOne', { count: item.questions })

/**
 * Mes sujets (`design/specs/screens/creation.md`, lab `/screens/creation?view=compact`) : onglet **Création** de
 * l'Accueil (2026-11-13, remplace l'entrée par Réglages). « Créer un sujet » en tête, puis « À traiter » (`todo` de
 * l'écran, avec une pastille) et Mes sujets, en pages. Les plafonds sont jugés par le serveur : un refus ouvre la feuille
 * Premium. Un sujet s'ouvre sur Mon sujet, brouillon ou publié.
 */
export function MyTopicsList() {
  const t = useT()
  const navigate = useNavigate()
  const workshop = useWorkshopScreen()
  const createTopic = useCreateTopic()
  const create = useWorkshopCommand({ error: 'workshop.createError' })
  const [createOpen, setCreateOpen] = useState(false)
  const [createKey, setCreateKey] = useState(0)
  const first = workshop.data?.pages[0]
  const topics = useMemo(() => contentOfPages(workshop.data?.pages, (page) => page.topics), [workshop.data])

  const openCreate = () => {
    setCreateKey((key) => key + 1)
    setCreateOpen(true)
  }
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
          description={t('home.errorText')}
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
          action={
            <Button full onClick={openCreate}>
              {t('workshop.create')}
            </Button>
          }
        />
      )
    const waiting = new Set(first.todo.map((item) => item.topic.topicId))
    const others = topics.filter((item) => !waiting.has(item.topic.topicId))
    return (
      <div className="grid gap-6 px-4">
        <Button full icon={PlusIcon} onClick={openCreate}>
          {t('workshop.create')}
        </Button>
        {quota.frozen && <FrozenNotice quota={quota} />}
        {first.todo.length > 0 && (
          <section className="grid gap-3">
            <SectionHeader title={t('workshop.todo')} />
            {rows(first.todo, quota)}
          </section>
        )}
        {others.length > 0 && (
          <section className="grid gap-3">
            {first.todo.length > 0 && <SectionHeader title={t('pending.creation')} />}
            {rows(others, quota)}
          </section>
        )}
        <FeedFooter {...feedFooterProps(workshop)} endLabel={t('profile.topicsEnd')} />
      </div>
    )
  }

  return (
    <>
      <CreateTopicSheet
        key={createKey}
        open={createOpen}
        busy={create.pending}
        onClose={() => setCreateOpen(false)}
        onCreate={({ name, category }) =>
          create.run(() =>
            createTopic.mutateAsync({ body: { names: { fr: name }, description: null, category, bannerUrl: null } }).then(({ topicId }) => {
              setCreateOpen(false)
              void navigate(ROUTES.myTopic(topicId))
            }),
          )
        }
      />
      {content()}
    </>
  )
}
