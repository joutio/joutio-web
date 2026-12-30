import { createTopicRequest, useCreateTopic, useNewTopic, workshopTopicName } from '@joutio/client/workshop'
import { ListChecksIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { BottomActions, Button, ListRow, ParallaxScreen, Pill, SectionHeader, tokens } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'
import { TopicRows } from './topic-rows'
import { TopicImageSheet, UniverseSheet } from './workshop-sheets'

type Sheet = 'universe' | 'image' | 'pictogram'

/** « Mon sujet » avant son enregistrement (`creation.md` § 1) : tout se saisit, rien ne part avant « Enregistrer ». */
export function NewTopicPage() {
  const t = useT()
  const navigate = useNavigate()
  const language = useLanguageStore((state) => state.language)
  const back = useBack(ROUTES.myTopics)
  const names = useNewTopic((state) => state.names)
  const category = useNewTopic((state) => state.category)
  const bannerUrl = useNewTopic((state) => state.bannerUrl)
  const pictogramUrl = useNewTopic((state) => state.pictogramUrl)
  const set = useNewTopic((state) => state.set)
  const createTopic = useCreateTopic()
  const save = useWorkshopCommand({ success: 'workshop.draftSaved', error: 'workshop.saveDraftError' })
  const [sheet, setSheet] = useState<Sheet>()
  const close = () => setSheet(undefined)

  const submit = () => {
    let topicId = ''
    void save.leave(
      async () => {
        topicId = (await createTopic.mutateAsync({ body: createTopicRequest(useNewTopic.getState()) })).topicId
      },
      () => {
        useNewTopic.getState().reset()
        void navigate(ROUTES.myTopic(topicId), { replace: true })
      },
    )
  }

  return (
    <ParallaxScreen
      image={bannerUrl ?? undefined}
      title={workshopTopicName(names, language, t)}
      eyebrow={category ? <Pill category={category}>{tokens.category[category].label}</Pill> : undefined}
      back={t('pending.creation')}
      onBack={back}
      intro={
        <div className="flex justify-start">
          <Pill tone="neutral">{t('workshop.unsaved')}</Pill>
        </div>
      }
      bottomBar={
        <BottomActions>
          <Button full size="L" loading={save.pending} onClick={submit}>
            {t('workshop.saveDraft')}
          </Button>
        </BottomActions>
      }
      overlay={
        <>
          <UniverseSheet open={sheet === 'universe'} value={category ?? ''} onClose={close} onChange={(next) => set({ category: next })} />
          <TopicImageSheet
            open={sheet === 'image'}
            title={t('workshop.thumbnail')}
            subtitle={t('workshop.optional')}
            hint={t('settings.bannerHint')}
            image={bannerUrl}
            onClose={close}
            onChange={(url) => {
              set({ bannerUrl: url })
              close()
            }}
          />
          <TopicImageSheet
            open={sheet === 'pictogram'}
            title={t('workshop.pictogram')}
            subtitle={t('workshop.pictogramSub')}
            hint={t('workshop.pictogramHint')}
            image={pictogramUrl}
            png
            onClose={close}
            onChange={(url) => {
              set({ pictogramUrl: url })
              close()
            }}
          />
        </>
      }
    >
      <div className="grid gap-6 px-4 pt-2 pb-8">
        <section className="grid gap-3">
          <SectionHeader title={t('workshop.topic')} />
          <TopicRows
            editable
            onName={() => void navigate(ROUTES.newTopicName)}
            onDescription={() => void navigate(ROUTES.newTopicDescription)}
            onUniverse={() => setSheet('universe')}
            onImage={() => setSheet('image')}
            onPictogram={() => setSheet('pictogram')}
            onTitles={() => void navigate(ROUTES.newTopicTitles)}
          />
        </section>
        <section className="grid gap-3">
          <SectionHeader title={t('workshop.content')} />
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            <ListRow icon={ListChecksIcon} label={t('workshop.questions')} control="chevron" onClick={() => void navigate(ROUTES.newTopicQuestions)} />
            <ListRow icon={UsersThreeIcon} label={t('workshop.team')} control="chevron" onClick={() => void navigate(ROUTES.newTopicTeam)} last />
          </div>
        </section>
      </div>
    </ParallaxScreen>
  )
}
