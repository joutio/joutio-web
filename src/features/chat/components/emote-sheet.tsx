import { chatEmotesOf, type Chat } from '@joutio/client/chat'
import { useT } from '@/lib/i18n'
import { EmoteTile, MobileSheet, type EmoteProps } from '@/ui'

/** Choix d'une emote : la toucher l'envoie et ferme la feuille. */
export function EmoteSheet({ chat, open, onClose, onSelect }: { chat: Chat; open: boolean; onClose: () => void; onSelect: (emote: EmoteProps['code']) => void }) {
  const t = useT()
  return (
    <MobileSheet open={open} onClose={onClose} title={t('chat.interact')}>
      <div className="grid grid-cols-3 gap-2">
        {chatEmotesOf(chat).map((code) => (
          <EmoteTile
            key={code}
            code={code}
            label={t(`collection.cosmetic.${code}`)}
            onSelect={() => {
              onSelect(code)
              onClose()
            }}
          />
        ))}
      </div>
    </MobileSheet>
  )
}
