import { CrownSimpleIcon, ImageIcon, PencilSimpleIcon, SquaresFourIcon, StickerIcon, TextAlignLeftIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { ListRow } from '@/ui'

/** La section Sujet de « Mon sujet », enregistré ou non. Gelé (`editable` à faux), les lignes restent sans s'ouvrir. */
export function TopicRows({ editable, onName, onDescription, onUniverse, onImage, onPictogram, onTitles }: {
  editable: boolean
  onName: () => void
  onDescription: () => void
  onUniverse: () => void
  onImage: () => void
  onPictogram: () => void
  onTitles: () => void
}) {
  const t = useT()
  const rows = [
    { icon: PencilSimpleIcon, label: t('workshop.name'), open: onName },
    { icon: TextAlignLeftIcon, label: t('workshop.description'), open: onDescription },
    { icon: SquaresFourIcon, label: t('workshop.universe'), open: onUniverse },
    { icon: ImageIcon, label: t('workshop.thumbnail'), open: onImage },
    { icon: StickerIcon, label: t('workshop.pictogram'), open: onPictogram },
    { icon: CrownSimpleIcon, label: t('workshop.titles'), open: onTitles },
  ]
  return (
    <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
      {rows.map(({ icon, label, open }, index) => (
        <ListRow key={label} icon={icon} label={label} control={editable ? 'chevron' : 'none'} disabled={!editable} onClick={editable ? open : undefined} last={index === rows.length - 1} />
      ))}
    </div>
  )
}
