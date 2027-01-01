import { BellIcon, GearSixIcon, HourglassIcon, LightningIcon, MagnifyingGlassIcon, PlusIcon, SparkleIcon, TrashIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useThemeStore } from '@/lib/theme'
import {
  Avatar,
  Badge,
  Banner,
  BarButton,
  BottomNav,
  Button,
  Chip,
  Dialog,
  EloSummary,
  EmptyState,
  FeedFooter,
  Field,
  IconButton,
  ListRow,
  Logo,
  MasteryRing,
  Menu,
  MobileSheet,
  SwipePages,
  Notice,
  PageDots,
  Pill,
  PlayerName,
  PlayerRow,
  Podium,
  Screen,
  SearchField,
  SectionHeader,
  SeekerCard,
  Segmented,
  Skeleton,
  SwipeDeck,
  Switch,
  Toast,
  UnlockSequence,
  type DeckExit,
  type SeekerCardProps,
} from '@/ui'
import { TABS } from '@/features/shell'

/**
 * Banc d'essai du socle (dev uniquement, `/dev/ui`) : chaque groupe de `web-kit.md` § 5, à comparer avec la galerie du
 * lab (`design`, `npm run dev`). Pas un écran du produit.
 */
export function DevUiPage() {
  const { preference, setPreference } = useThemeStore()
  const [sheet, setSheet] = useState(false)
  const [dialog, setDialog] = useState(false)
  const [review, setReview] = useState(false)
  const [slide, setSlide] = useState(0)
  const [unlock, setUnlock] = useState(false)
  const [step, setStep] = useState(0)
  const [toggle, setToggle] = useState(true)
  const [segment, setSegment] = useState<'all' | 'week' | 'month'>('all')
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('home')

  return (
    <Screen
      title="Socle"
      actions={<BarButton icon={BellIcon} label="Notifications" badge={3} />}
      bottomNav={
        <BottomNav
          items={TABS.map((item) => ({ key: item.key, label: item.key, icon: item.icon, badge: item.key === 'social' ? 2 : undefined }))}
          active={tab}
          action={{ label: 'Jouer', icon: LightningIcon, ready: toggle, count: 2, description: 'Jouer', onClick: () => undefined }}
          onChange={setTab}
        />
      }
      overlay={
        <>
          <MobileSheet open={sheet} onClose={() => setSheet(false)} title="Feuille" subtitle="Échap, scrim ou bouton">
            <ListRow label="Première ligne" sub="Avec sous-titre" />
            <ListRow label="Interrupteur" control="toggle" on={toggle} onToggle={setToggle} last />
          </MobileSheet>
          {/* Pages à balayer (défilement natif aimanté) dans une feuille haute (Vaul) : chaque page défile verticalement. */}
          <MobileSheet open={review} onClose={() => setReview(false)} title="Carrousel" subtitle={`Page ${slide + 1} sur 3`} tall>
            <SwipePages
              className="-mx-4 h-full"
              value={String(slide)}
              onChange={(next) => setSlide(Number(next))}
              pages={[0, 1, 2].map((page) => ({
                value: String(page),
                content: (
                  <div className="jo-no-scrollbar grid h-full gap-2 overflow-y-auto overscroll-y-contain px-4">
                    {Array.from({ length: 24 }, (_, row) => (
                      <ListRow key={row} label={`Page ${page + 1} · ligne ${row + 1}`} last={row === 23} />
                    ))}
                  </div>
                ),
              }))}
            />
          </MobileSheet>
          {unlock && (
            <div className="absolute inset-0 z-30">
              <UnlockSequence
                step={step}
                slides={[0, 1, 2].map((page) => (
                  <div key={page} className="grid flex-1 place-items-center jo-type-title-1">
                    Déblocage {page + 1}
                  </div>
                ))}
                onStepChange={setStep}
                onContinue={() => (step === 2 ? setUnlock(false) : setStep(step + 1))}
                onBack={() => setUnlock(false)}
              />
            </div>
          )}
          <Dialog
            open={dialog}
            onClose={() => setDialog(false)}
            title="Supprimer ?"
            message="Cette action est définitive."
            icon={TrashIcon}
            tone="danger"
            actions={[
              { label: 'Supprimer', variant: 'filled', tone: 'destructive', onClick: () => setDialog(false) },
              { label: 'Annuler', variant: 'plain', onClick: () => setDialog(false) },
            ]}
          />
        </>
      }
    >
      <div className="grid gap-8 px-4 py-4">
        <section className="grid gap-3">
          <SectionHeader title="Thème" />
          <Segmented
            label="Thème"
            value={preference}
            onChange={setPreference}
            options={[
              { value: 'system', label: 'Système' },
              { value: 'light', label: 'Clair' },
              { value: 'dark', label: 'Sombre' },
            ]}
          />
        </section>

        <section className="grid gap-3">
          <SectionHeader title="1 · Primitives" />
          <div className="flex flex-wrap gap-2">
            <Button variant="filled">Jouer</Button>
            <Button variant="tinted">Suivre</Button>
            <Button variant="gray">Annuler</Button>
            <Button variant="plain">Tout voir</Button>
            <Button variant="filled" loading>
              Chargement
            </Button>
            <Button variant="filled" tone="destructive" icon={TrashIcon}>
              Supprimer
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <IconButton icon={PlusIcon} label="Ajouter" />
            <IconButton icon={GearSixIcon} label="Réglages" badge="dot" />
            <Pill tone="online">En ligne</Pill>
            <Pill tone="pending">En attente</Pill>
            <Badge>Nouveau</Badge>
            <Badge variant="accent">Premium</Badge>
            <Badge variant="tier" tier="DIAMANT">
              Diamant
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Avatar name="Camille Durand" size="lg" presence="online" />
            <Avatar name="Léo Martin" size="xl" tier="OR" />
            <Avatar name="Inès Benali" size="xl" tier="DIAMANT" />
            <Logo variant="lockup" size={28} />
          </div>
          <div className="grid gap-2">
            <Skeleton width="60%" />
            <Skeleton shape="row" />
          </div>
        </section>

        <section className="grid gap-8">
          <SectionHeader title="2 · Résultat" />
          <EloSummary elo={856} delta={14} rank="Or" floor={800} next={{ rank: 'Platine', at: 1000 }} />
          <EloSummary elo={792} delta={-16} rank="Argent" floor={600} next={{ rank: 'Or', at: 800 }} />
          <EloSummary elo={2410} delta={0} rank="Diamant" floor={2200} />
          <MasteryRing tier="Or" next="Platine" gained={130} remaining={166} />
          <MasteryRing tier="Or" next="Platine" gained={46} remaining={166} size={104} state="pending" />
          <PageDots count={3} index={1} />
        </section>

        <section className="grid gap-3">
          <SectionHeader title="3 · Listes et formulaires" />
          <div className="rounded-jo-lg bg-jo-surface">
            <ListRow label="Notifications" icon={BellIcon} control="toggle" on={toggle} onToggle={setToggle} />
            <ListRow label="Langue" control="value" value="Français" />
            <ListRow label="Supprimer mon compte" destructive last />
          </div>
          <Segmented label="Période" value={segment} onChange={setSegment} options={[{ value: 'all', label: 'Tout' }, { value: 'week', label: 'Semaine' }, { value: 'month', label: 'Mois' }]} />
          <div className="flex items-center gap-3">
            <Switch label="Activer" checked={toggle} onChange={setToggle} />
            <Chip selected icon={SparkleIcon}>
              Pour toi
            </Chip>
            <Chip count={12}>Science</Chip>
          </div>
          <Field label="Pseudo" placeholder="Ton pseudo" hint="3 à 20 caractères" counter="0/20" />
          <Field label="Email" defaultValue="pas-un-email" error="Adresse invalide" />
          <SearchField value={query} onChange={setQuery} />
        </section>

        <section className="grid gap-3">
          <SectionHeader title="4 · Superpositions et retours" />
          <div className="flex flex-wrap gap-2">
            <Button variant="gray" onClick={() => setReview(true)}>
              Carrousel
            </Button>
            <Button
              variant="gray"
              onClick={() => {
                setStep(0)
                setUnlock(true)
              }}
            >
              Déblocages
            </Button>
            <Button variant="gray" onClick={() => setSheet(true)}>
              Ouvrir la feuille
            </Button>
            <Button variant="gray" onClick={() => setDialog(true)}>
              Ouvrir le dialogue
            </Button>
          </div>
          <PlayerName name="Nadjim" premium className="jo-type-title-2" badgeSize={22} />
          <PlayerRow name="Camille Durand" premium sub="En ligne" chevron last />
          <Podium players={[{ name: 'Nadjim', premium: true, value: '1 200', onOpen: () => undefined }, { name: 'Idriss B.', value: '980' }, { name: 'Léa', value: '870', premium: true }]} />
          <Toast tone="success" title="Lien copié" />
          <Toast title="Camille te défie" description="Histoire de France" actor={{ name: 'Camille Durand', tier: 'OR' }} />
          <Notice tone="info" title="Entraînement" message="Cette partie ne compte ni pour l'Elo ni pour l'XP." />
          <Notice tone="live" title="Partie en cours" message="Contre Léo, manche 3" action={{ label: 'Reprendre' }} />
          <Banner connection="reconnecting" />
          <Banner tone="info" title="Ouvrir dans l'app" action={{ label: 'Ouvrir' }} />
          <Menu items={[{ label: 'Partager', checked: false }, { label: 'Signaler', destructive: true, separated: true }]} />
        </section>

        <section className="grid gap-3">
          <SectionHeader title="5 · Contenu" subtitle="Sections, vide, fin de liste" action={<Button variant="plain" size="S">Tout voir</Button>} />
          <EmptyState icon={HourglassIcon} title="Rien pour l'instant" description="Tes parties apparaîtront ici." />
          <EmptyState icon={MagnifyingGlassIcon} title="Aucun résultat" />
          <FeedFooter state="more" pages={1} />
          <FeedFooter state="error" pages={2} />
          <FeedFooter state="end" pages={3} />
        </section>

        <section className="grid gap-3">
          <SectionHeader title="6 · Jouer" subtitle="Cartes à glisser" />
          <DeckDemo />
        </section>
      </div>
    </Screen>
  )
}

const STATS = { wins: '54 %', games: '128', stake: 10, seconds: 48 }
const SEEKERS: readonly SeekerCardProps[] = [
  { ...STATS, name: 'Idriss B.', tier: 'OR', rating: 867, title: 'Alchimiste', country: '🇫🇷 France', topic: 'Les temples de Karnak', category: 'HISTORY', official: true },
  { ...STATS, name: 'Camille D.', tier: 'BRONZE', rating: 512, title: 'Volcanologue' },
  { ...STATS, name: 'Maximilien-Alexandre de la Tour', tier: 'DIAMANT', rating: 1840, title: 'Navigatrice au long cours', topic: 'Les grands détecteurs du CERN et la chasse au boson de Higgs', category: 'SCIENCE', official: true, bonus: 'XP +50 %' },
]

/** La pile tourne : la carte sortie repasse en dernier. */
function DeckDemo() {
  const [order, setOrder] = useState(SEEKERS)
  const [exit, setExit] = useState<DeckExit>()
  const leave = (direction: DeckExit['direction']) => setExit({ key: order[0]!.name, direction })
  return (
    <>
      <SwipeDeck
        className="h-[480px]"
        cards={order.map((seeker) => ({ key: seeker.name, content: <SeekerCard {...seeker} /> }))}
        labels={{ left: 'Passer', right: 'Jouer' }}
        exit={exit}
        onRelease={setExit}
        onExited={() => {
          setExit(undefined)
          setOrder(([first, ...others]) => [...others, first!])
        }}
      />
      <div className="grid grid-cols-3 gap-2">
        <Button variant="gray" tone="neutral" onClick={() => leave('left')}>Passer</Button>
        <Button variant="gray" tone="neutral" onClick={() => leave('expired')}>Expirer</Button>
        <Button onClick={() => leave('right')}>Jouer</Button>
      </div>
    </>
  )
}
