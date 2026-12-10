import { describe, expect, it } from 'vitest'
import type { NotificationResponse } from '@joutio/client/notifications'
import { durationParts } from '@/shared/duration'
import { createNotificationDeduplicator, noticeOf, notificationTarget, shouldToast } from './notification-target'
import { dayOf } from './inbox'

const notice = (patch: Partial<NotificationResponse>): NotificationResponse => ({
  notificationId: 'n1',
  recipientId: 'u1',
  type: 'FOLLOW',
  actorId: 'u2',
  sourceId: 's1',
  topicId: null,
  gameId: null,
  topicUnpublishReason: null,
  expiresAt: null,
  readAt: null,
  createdAt: '2026-11-12T10:00:00Z',
  version: 1,
  ...patch,
})

describe('notificationTarget', () => {
  const now = Date.parse('2026-11-12T12:00:00Z')

  it('opens the player page for a follower, nothing for an accepted or declined challenge', () => {
    expect(notificationTarget(notice({ type: 'FOLLOW' }), now)).toEqual({ kind: 'player', id: 'u2' })
    expect(notificationTarget(notice({ type: 'CHALLENGE_DECLINED' }), now)).toEqual({ kind: 'none' })
    expect(notificationTarget(notice({ type: 'ROOM_ACCEPTED', sourceId: 'r1' }), now)).toEqual({ kind: 'none' })
  })

  it('opens Challenges for a received challenge and the room for a nudge', () => {
    expect(notificationTarget(notice({ type: 'CHALLENGE_RECEIVED', sourceId: 'c1' }), now)).toEqual({ kind: 'challenges', tab: 'received' })
    expect(notificationTarget(notice({ type: 'WIZZ', sourceId: 'r1' }), now)).toEqual({ kind: 'room', id: 'r1' })
  })

  it('falls back when the invitation has expired', () => {
    expect(notificationTarget(notice({ type: 'WIZZ', sourceId: 'r1', expiresAt: '2026-11-12T11:00:00Z' }), now)).toEqual({ kind: 'fallback', challenges: 'received', expired: true })
  })

  it('opens the reports of the question for a report, and the topic for a draft', () => {
    expect(notificationTarget(notice({ type: 'QUESTION_REPORTED', actorId: null, topicId: 't1', sourceId: 'rep1' }), now)).toEqual({ kind: 'report', topicId: 't1', reportId: 'rep1' })
    expect(notificationTarget(notice({ type: 'TOPIC_UNPUBLISHED', actorId: null, topicId: 't1' }), now)).toEqual({ kind: 'workshop', id: 't1' })
  })
})

describe('noticeOf', () => {
  it('reads a pushed notification as an unread inbox line with its actor', () => {
    const { userId: _recipient, ...fields } = { userId: 'u1', ...notice({}) }
    const { actorId: _actor, readAt: _read, version: _version, ...pushed } = fields
    expect(noticeOf({ ...pushed, actor: { playerId: 'u2', pseudonym: 'Ada' } })).toEqual(notice({ version: 0 }))
  })
})

describe('dayOf', () => {
  const now = new Date(2026, 10, 12, 15)
  it('splits today, the last six days and older', () => {
    expect(dayOf(new Date(2026, 10, 12, 1).toISOString(), now)).toBe('today')
    expect(dayOf(new Date(2026, 10, 8, 12).toISOString(), now)).toBe('week')
    expect(dayOf(new Date(2026, 10, 1, 12).toISOString(), now)).toBe('older')
  })
})

describe('durationParts', () => {
  it('reads days beyond two days, hours beyond an hour, minutes otherwise', () => {
    expect(durationParts(3 * 86_400_000)).toEqual({ unit: 'days', count: 3 })
    expect(durationParts(23 * 3_600_000 + 1)).toEqual({ unit: 'hours', count: 23 })
    expect(durationParts(10_000)).toEqual({ unit: 'minutes', count: 1 })
  })
})

describe('shouldToast', () => {
  const now = Date.parse('2026-11-12T12:00:00Z')

  it('announces an unread, live notification while the tab is visible', () => {
    expect(shouldToast(notice({ type: 'CHALLENGE_RECEIVED', sourceId: 'c1' }), true, now)).toBe(true)
    expect(shouldToast(notice({ type: 'FOLLOW' }), true, now)).toBe(true)
  })

  it('stays silent for a hidden tab, a read or expired notification, and a rematch', () => {
    expect(shouldToast(notice({}), false, now)).toBe(false)
    expect(shouldToast(notice({ readAt: '2026-11-12T11:00:00Z' }), true, now)).toBe(false)
    expect(shouldToast(notice({ expiresAt: '2026-11-12T11:59:00Z' }), true, now)).toBe(false)
    expect(shouldToast(notice({ type: 'CHALLENGE_RECEIVED', gameId: 'g1' }), true, now)).toBe(false)
  })
})

describe('createNotificationDeduplicator', () => {
  it('lets each notification through once', () => {
    const dedupe = createNotificationDeduplicator(2)
    expect(dedupe('a')).toBe(true)
    expect(dedupe('a')).toBe(false)
    expect(dedupe('b')).toBe(true)
    expect(dedupe('c')).toBe(true)
    expect(dedupe('a')).toBe(true)
  })
})
