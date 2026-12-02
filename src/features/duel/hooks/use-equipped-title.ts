import { useTopic } from '@joutio/client/topics'
import { topicName } from '@/shared/topics'
import { tokens, type TierCode } from '@/ui'

/**
 * Nom du titre porté (`topicId:TIER`) : les vues ne portent que la clé, le nom vient des titres du sujet, avec le repli
 * « Palier · Sujet » (même règle que la fiche joueur).
 */
export function useEquippedTitle(key: string | null | undefined, language: string): string | undefined {
  const [topicId = '', tier] = (key ?? '').split(':') as [string?, TierCode?]
  const topic = useTopic(topicId || undefined).data
  if (!tier || !topic) return undefined
  return topic.titles[language]?.[tier] ?? topic.titles.fr?.[tier] ?? `${tokens.tier[tier].label} · ${topicName(topic.names, language)}`
}
