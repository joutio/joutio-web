import { useSessionScreen } from '@joutio/client/account'
import { cosmeticOf, traitCosmeticOf, useAvatarScreen, type CosmeticSummary, type PlayerAvatar } from '@joutio/client/player'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ArticleSheet } from '@/features/profile'
import { useLanguageStore, useT } from '@/lib/i18n'
import { useTabParam } from '@/shared/use-tab-param'
import { avatarImage, loadAvatarStyle, withStyle } from '@/shared/avatar'
import { t as avatarLabel } from '@/shared/avatar/i18n'
import { getAvatarStyle, humanizeVariant, isAvatarStyleLoaded, NONE_LABEL_KEY, type AvatarStyleSection } from '@/shared/avatar/styles'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Avatar, ColorSwatch, Button, Segmented, FormScreen, OptionTile, RadioGroup, SectionHeader, TabPanel, type TabPage } from '@/ui'

const STYLES_TO_LOAD = ['micah', 'lorelei', 'notionists'] as const

/** Grille adaptative : largeur minimale de vignette, 3 colonnes sur un téléphone. */
const TILES = 'grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-3">
    <SectionHeader title={title} />
    {children}
  </section>
)

/** Le brouillon d'Éditer le profil : l'avatar en cours, et de quoi le remplacer. */
export type AvatarDraft = { avatar: PlayerAvatar; onValidate: (avatar: PlayerAvatar) => void }

/** Libellé d'une variante : celui du dictionnaire, sinon « Variante 3 », sinon l'identifiant (comme le mobile). */
function variantLabel(section: AvatarStyleSection, variant: string) {
  const key = section.labelKeys?.[variant]
  if (key) return avatarLabel(key)
  const humanized = humanizeVariant(variant)
  return humanized ? avatarLabel(humanized.key, { number: humanized.number }) : variant
}

/**
 * Éditeur d'avatar (`design/specs/screens/avatar.md`), identique à `joutio-mobile` : onglet Style, puis **un onglet par
 * partie** du style choisi (yeux, sourcils, nez…, 2026-11-14), avec ses variantes (« Aucun » si l'élément est
 * facultatif) et sa couleur. La barre défile ; seuls l'onglet ouvert et ses voisins sont rendus.
 * Les vignettes suivent une grille adaptative (largeur minimale, 3 colonnes sur un téléphone). L'avatar de base est
 * celui du Profil, les initiales, sans aucun réglage : avec lui, seul l'onglet Style reste (2026-11-12). Aperçu fixe de
 * 140 px, l'avatar seul sans cadre de rang. Posé sur Éditer le profil : Valider (actif au premier changement) rend le choix à son
 * brouillon, seul à l'enregistrer.
 */
export function AvatarEditorPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const pseudonym = useSessionScreen().data?.player?.pseudonym ?? ''
  const screen = useAvatarScreen().data
  const { avatar: initial, onValidate } = useOutletContext<AvatarDraft>()
  const [picked, setPicked] = useState<PlayerAvatar | null>(null)
  const choice = picked ?? initial
  const [tab, setTab] = useTabParam<string>(null, 'style')
  const [ready, setReady] = useState(() => STYLES_TO_LOAD.every((style) => isAvatarStyleLoaded(style)))
  const seed = screen?.loadout.playerId ?? ''

  // Tous les styles sont rendus dans les cartes : on les charge une fois, puis l'aperçu est synchrone.
  useEffect(() => {
    let active = true
    void Promise.all(STYLES_TO_LOAD.map((style) => loadAvatarStyle(style))).then(() => active && setReady(true))
    return () => {
      active = false
    }
  }, [])

  const close = useBack(ROUTES.editProfile)
  const preview = (avatar: PlayerAvatar) => avatarImage(avatar, seed)
  const styleId = choice.style.toLowerCase()
  const dicebear = choice.style !== 'BASE' && ready
  const definition = useMemo(() => (dicebear ? getAvatarStyle(styleId) : undefined), [dicebear, styleId])
  const sections = useMemo(() => (definition?.groups ?? []).flatMap((group) => group.sections), [definition])
  const tabs = [{ value: 'style', label: t('avatar.tabStyle') }, ...sections.map((item) => ({ value: item.id, label: avatarLabel(item.labelKey) }))]
  const changed = picked !== null && JSON.stringify(picked) !== JSON.stringify(initial)
  const articles = (screen?.cosmetics ?? []).map((cosmetic) => cosmeticOf(cosmetic, t, language))
  const [locked, setLocked] = useState<CosmeticSummary>()
  const [lockedOpen, setLockedOpen] = useState(false)
  const showLocked = (article?: CosmeticSummary) => {
    setLocked(article)
    setLockedOpen(true)
  }
  const set = (patch: Record<string, string>) => setPicked({ ...choice, traits: { ...choice.traits, ...patch } })

  const section = (item: AvatarStyleSection) => {
    const title = avatarLabel(item.labelKey)
    const colorTitle = item.colorLabelKey ? avatarLabel(item.colorLabelKey) : avatarLabel('avatar.color')
    const value = (field: string) => choice.traits[field] ?? (definition?.defaults as Record<string, string | undefined> | undefined)?.[field]
    const colors = item.colorField && item.colors && (
      <RadioGroup label={colorTitle} className="flex flex-wrap gap-1">
        {item.colors.map((color, index) => {
          const field = item.colorField as string
          return <ColorSwatch key={color} color={color} label={`${colorTitle} ${index + 1}`} selected={value(field) === color} onSelect={() => set({ [field]: color })} />
        })}
      </RadioGroup>
    )
    return (
      <div key={item.id} className="grid gap-5">
        {item.variantField && item.variants && (
          <RadioGroup label={title} className={TILES}>
            {[...(item.allowsNone ? ['none'] : []), ...item.variants].map((variant) => {
              const field = item.variantField as string
              const article = traitCosmeticOf(articles, { style: choice.style, trait: field, value: variant })
              return (
                <OptionTile
                  key={variant}
                  label={variant === 'none' ? avatarLabel(NONE_LABEL_KEY) : variantLabel(item, variant)}
                  image={preview({ ...choice, traits: { ...choice.traits, [field]: variant } }) ?? ''}
                  selected={value(field) === variant}
                  locked={article && !article.usable}
                  // Ce qui est verrouillé vient de l'écran : rien à choisir avant lui.
                  onSelect={screen ? () => set({ [field]: variant }) : undefined}
                  onLocked={() => showLocked(article)}
                />
              )
            })}
          </RadioGroup>
        )}
        {/* Partie sans variantes (peau, fond) : l'onglet porte déjà son nom, la palette se passe de titre. */}
        {colors && (item.variantField ? <Section title={colorTitle}>{colors}</Section> : colors)}
      </div>
    )
  }

  const page = (content: ReactNode, gap = 'gap-6') => <div className={`grid min-w-0 content-start px-4 pb-4 ${gap}`}>{content}</div>
  const allPages: readonly TabPage<string>[] = [
    {
      value: 'style',
      content: page(
        <RadioGroup label={t('avatar.tabStyle')} className={TILES}>
          {articles.map((article) => {
            const { avatarStyle } = article
            if (!avatarStyle) return null
            return (
              <OptionTile
                key={article.code}
                label={article.title}
                name={pseudonym}
                image={preview(withStyle(choice, avatarStyle))}
                selected={avatarStyle === choice.style}
                locked={!article.usable}
                // Choisir un style suppose ses réglages de référence : on attend la fin du chargement.
                onSelect={ready ? () => setPicked(withStyle(choice, avatarStyle)) : undefined}
                onLocked={() => showLocked(article)}
              />
            )
          })}
        </RadioGroup>,
      ),
    },
    ...sections.map((item) => ({ value: item.id, content: page(section(item)) })),
  ]
  // Chaque vignette est un rendu DiceBear : seuls l'onglet ouvert et ses voisins (pour le balayage) sont rendus.
  const current = tabs.some((option) => option.value === tab) ? tab : 'style'
  const active = Math.max(0, allPages.findIndex((item) => item.value === current))
  const pages = allPages.map((item, index) => (Math.abs(index - active) <= 1 ? item : { ...item, content: null }))

  return (
    <FormScreen
      title={t('avatar.title')}
      back={t('profile.edit')}
      onBack={close}
      fill
      compact
      overlay={<ArticleSheet article={locked} open={lockedOpen} onClose={() => setLockedOpen(false)} />}
      footer={
        <Button
          full
          size="L"
          disabled={!changed}
          onClick={() => {
            onValidate(choice)
            close()
          }}
        >
          {t('account.validate')}
        </Button>
      }
    >
      <div className="flex h-full flex-col">
        <div className="grid flex-none justify-items-center py-3">
          <Avatar name={pseudonym} src={preview(choice)} size="preview" />
        </div>
        <div className="flex-none px-4 pb-3">
          <Segmented tabs label={t('avatar.tabs')} options={tabs} value={current} onChange={setTab} scrollable={tabs.length > 4} />
        </div>
        <div className="jo-no-scrollbar min-h-0 flex-1 overflow-y-auto">
          <TabPanel value={current} pages={pages} />
        </div>
      </div>
    </FormScreen>
  )
}
