import type { NotificationItem } from '@joutio/client/account'
import { translate } from '@joutio/client/core/i18n'
import { describe, expect, it } from 'vitest'
import type { Translator } from '@/lib/i18n'
import { notificationText, toastIdOf } from './notification-presentation'

const t: Translator = (key, values) => translate('fr', key, values)
const player = (pseudonym: string, guest = false) => ({ playerId: pseudonym, pseudonym, avatar: null, premium: false, suspended: false, guest })
const topic = { topicId: 't1', name: 'Rome', category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: true }
const notice = (values: object) => ({ notificationId: 'n1', sourceId: 's1', actor: null, topic: null, gameId: null, seekers: [], ...values }) as unknown as NotificationItem

describe('notificationText', () => {
  it('dit qui cherche, et sur quel sujet', () => {
    const seeking = notice({ type: 'PLAYER_SEEKING', actor: player('zoe'), topic, seekers: [{ player: player('zoe'), topic }] })
    expect(notificationText(seeking, t)).toEqual({ title: 'zoe cherche une partie', body: 'Rome' })
  })

  it('appelle « Invité » qui joue sans compte', () => {
    expect(notificationText(notice({ type: 'CHALLENGE_RECEIVED', gameId: 'g1', actor: player('x7', true) }), t).title).toContain('Invité')
  })
})

describe('toastIdOf', () => {
  it('met à jour le toast d’une même alerte, empile les autres', () => {
    expect(toastIdOf(notice({ type: 'PLAYER_SEEKING', notificationId: 'n1' }))).toBe(toastIdOf(notice({ type: 'PLAYER_SEEKING', notificationId: 'n2' })))
    expect(toastIdOf(notice({ type: 'FOLLOW', notificationId: 'n1' }))).not.toBe(toastIdOf(notice({ type: 'FOLLOW', notificationId: 'n2' })))
  })
})
