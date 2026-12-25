import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { ImagePicker, ListRow, MobileSheet, RadioGroup, tokens, type CategoryCode } from '@/ui'
import { useImageUpload } from '../hooks/use-image-upload'

const UNIVERSES = Object.keys(tokens.category) as CategoryCode[]

/** Univers d'un sujet : feuille à 17 choix, appliquée au choix. */
export function UniverseSheet({ open, value, busy = false, onClose, onChange }: { open: boolean; value: string; busy?: boolean; onClose: () => void; onChange: (category: CategoryCode) => unknown }) {
  const t = useT()
  const [picked, setPicked] = useState<CategoryCode>()
  return (
    <MobileSheet open={open} onClose={onClose} title={t('workshop.universe')} tall>
      <RadioGroup label={t('workshop.universe')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
        {UNIVERSES.map((option, index) => (
          <ListRow
            key={option}
            label={tokens.category[option].label}
            control="radio"
            on={value === option}
            loading={busy && picked === option}
            disabled={busy}
            onToggle={() => {
              setPicked(option)
              // Un envoi garde la feuille ouverte jusqu'à sa réponse ; un choix local la ferme tout de suite.
              const result = onChange(option)
              if (result instanceof Promise) void result.then(onClose)
              else onClose()
            }}
            last={index === UNIVERSES.length - 1}
          />
        ))}
      </RadioGroup>
    </MobileSheet>
  )
}

/** Vignette ou pictogramme du sujet : l'image s'applique dès l'envoi, la corbeille la retire. */
export function TopicImageSheet({ open, title, subtitle, hint, image, png = false, busy = false, onClose, onChange }: {
  open: boolean
  title: string
  subtitle: string
  hint: string
  image: string | null | undefined
  png?: boolean
  /** Envoi en cours. */
  busy?: boolean
  onClose: () => void
  onChange: (url: string | null) => void
}) {
  const { progress, progressHint, pick, field } = useImageUpload(onChange, png)
  return (
    <MobileSheet open={open} onClose={onClose} title={title} subtitle={subtitle}>
      <ImagePicker image={image ?? undefined} hint={progressHint ?? hint} progress={progress} busy={busy} onPick={pick} onRemove={() => onChange(null)} />
      {field}
    </MobileSheet>
  )
}

