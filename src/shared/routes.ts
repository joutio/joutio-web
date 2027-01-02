/** Onglets de Social (`social.md` § 1). */
import type { GuestReason, SocialSection } from '@joutio/client/account'

export type { SocialSection }
export const SOCIAL_SECTIONS: readonly SocialSection[] = ['challenges', 'rooms', 'players']

/**
 * URLs de `design/specs/platforms/web.md` § 2. Le serveur n'expose pas encore de slug de sujet : la fiche sujet
 * s'adresse par son identifiant (`/topics/{topicId}`) jusqu'à ce qu'il en expose un.
 */
/** Catégories des Réglages, une page chacune. */
export type SettingsPage = 'account' | 'privacy' | 'notifications' | 'game' | 'help'

/** Le passé d'un joueur lu par le staff, une page chacun (`moderation.md` § 4). */
export type PlayerPast = 'suspensions' | 'premium'
export const PLAYER_PASTS: readonly PlayerPast[] = ['suspensions', 'premium']

const ofTopic = (topicId?: string) => (topicId ? `?topic=${encodeURIComponent(topicId)}` : '')

export const ROUTES = {
  home: '/',
  /** Connexion, et la seule page qui demande un compte à un invité : sa raison fait le titre. */
  account: (reason: GuestReason) => `/welcome?reason=${reason}`,
  topics: '/topics',
  topic: (topicId: string) => `/topics/${encodeURIComponent(topicId)}`,
  topicLeaderboard: (topicId: string) => `/topics/${encodeURIComponent(topicId)}/leaderboard`,
  myGames: (topicId?: string) => (topicId ? `/me/games?topicId=${encodeURIComponent(topicId)}` : '/me/games'),
  /** Toutes les parties contre un joueur (`historique.md` § 2). */
  gamesAgainst: (opponentId: string) => `/me/games?opponentId=${encodeURIComponent(opponentId)}`,
  me: '/me',
  myTitles: '/me/titles',
  /** Tout le Coffre (`coffre.md`). */
  myCollection: '/me/collection',
  settings: '/me/settings',
  /** Page d'une catégorie des Réglages (`reglages.md` § 1). */
  settingsPage: (page: SettingsPage) => `/me/settings/${page}`,
  /** Signaler un bug, poussé depuis Aide et à propos (`reglages.md` § 6). */
  reportBug: '/me/settings/help/bug',
  /** Joueurs bloqués, poussé depuis Confidentialité (`reglages.md` § 1). */
  blockedPlayers: '/me/settings/privacy/blocked',
  /** Éditer le profil (`editer-profil.md`). */
  editProfile: '/me/edit',
  /** Mon avatar, posé sur Éditer le profil : son choix part avec le reste du brouillon. */
  avatar: '/me/edit/avatar',
  /** Suppression du compte, poussée depuis Compte. */
  deleteAccount: '/me/settings/delete',
  /** Création : Mes sujets = onglet Création de l'Accueil (2026-11-13) ; l'atelier reste sous `/me/topics/{id}`. */
  myTopics: '/?tab=creation',
  /** Formulaires, chacun son écran (`formulaires.md` § FormScreen). */
  /** Sujet pas encore enregistré : sa saisie reste dans l'app (`useNewTopic`). */
  newTopic: '/me/topics/new',
  newTopicName: '/me/topics/new/name',
  newTopicDescription: '/me/topics/new/description',
  newTopicTitles: '/me/topics/new/titles',
  newTopicQuestions: '/me/topics/new/questions',
  newTopicQuestion: (key?: string) => `/me/topics/new/questions/${key ?? 'new'}`,
  newTopicTeam: '/me/topics/new/team',
  topicName: (topicId: string) => `/me/topics/${encodeURIComponent(topicId)}/name`,
  topicDescription: (topicId: string) => `/me/topics/${encodeURIComponent(topicId)}/description`,
  topicTitles: (topicId: string) => `/me/topics/${encodeURIComponent(topicId)}/titles`,
  topicClosure: (topicId: string) => `/me/topics/${encodeURIComponent(topicId)}/closure`,
  rejectQuestion: (topicId: string, questionId: string) => `/me/topics/${encodeURIComponent(topicId)}/moderation/reject/${encodeURIComponent(questionId)}`,
  birthDate: '/me/settings/account/birth-date',
  reportTopic: (topicId: string) => `/topics/${encodeURIComponent(topicId)}/report`,
  reportPlayer: (userId: string) => `/players/${encodeURIComponent(userId)}/report`,
  resultRewards: (gameId: string) => `/games/${encodeURIComponent(gameId)}/result/rewards`,
  reportResultPlayer: (gameId: string) => `/games/${encodeURIComponent(gameId)}/result/report-player`,
  reportResultQuestion: (gameId: string, round: number) => `/games/${encodeURIComponent(gameId)}/result/report-question/${round}`,
  myTopic: (topicId: string) => `/me/topics/${encodeURIComponent(topicId)}`,
  topicQuestions: (topicId: string) => `/me/topics/${encodeURIComponent(topicId)}/questions`,
  /** Éditeur de question ; `resolve` : enregistrer clôt les signalements ouverts (ouvert depuis les Signalements). */
  questionEditor: (topicId: string, questionId?: string, resolve = false) =>
    `/me/topics/${encodeURIComponent(topicId)}/questions/${questionId ? encodeURIComponent(questionId) : 'new'}${resolve ? '?resolve=1' : ''}`,
  topicTeam: (topicId: string) => `/me/topics/${encodeURIComponent(topicId)}/team`,
  topicModeration: (topicId: string, tab?: 'reports') => `/me/topics/${encodeURIComponent(topicId)}/moderation${tab ? `?tab=${tab}` : ''}`,
  /** Signalements d'une question, en file ; `highlight` : signalement de la notification. */
  questionReports: (topicId: string, questionId: string, highlight?: string) =>
    `/me/topics/${encodeURIComponent(topicId)}/reports/${encodeURIComponent(questionId)}${highlight ? `?highlight=${encodeURIComponent(highlight)}` : ''}`,
  /** Signalements de la question d'un signalement, ouverts depuis une notification (`notifications.md` § 2). */
  questionReport: (reportId: string) => `/me/reports/${encodeURIComponent(reportId)}`,
  /** Série et Sujets joués : écrans poussés du Profil, absents de `web.md` § 2. */
  myPlayedTopics: '/me/played',
  /** Le serveur n'expose pas de slug de joueur : la fiche s'adresse par son identifiant. */
  player: (userId: string) => `/players/${encodeURIComponent(userId)}`,
  result: (gameId: string) => `/games/${encodeURIComponent(gameId)}/result`,
  game: (gameId: string) => `/games/${encodeURIComponent(gameId)}`,
  /** Salon de préparation : absent de `web.md` § 2, aligné sur l'API (`/api/rooms/{id}`). */
  room: (roomId: string) => `/rooms/${encodeURIComponent(roomId)}`,
  /** Le chat de partie, posé sur le salon puis sur le résultat. */
  roomChat: (roomId: string) => `/rooms/${encodeURIComponent(roomId)}/chat`,
  resultChat: (gameId: string) => `/games/${encodeURIComponent(gameId)}/result/chat`,
  /** Jouer : les joueurs qui sont là ou qui cherchent, ouvert par l'éclair de la barre. */
  quickMatch: '/quick-match',
  /** Ma présence, posée sur Jouer. */
  quickMatchPresence: '/quick-match/presence',
  /** Matchmaking (`web.md` § 2 : `/play`), la recherche en paramètre. */
  play: (matchmakingId: string) => `/play?matchmaking=${encodeURIComponent(matchmakingId)}`,
  /** Duel abandonné avant de commencer (`matchmaking.md`) : la raison se lit sur son salon. */
  abortedDuel: (roomId: string) => `/play?room=${encodeURIComponent(roomId)}`,
  join: (roomId: string) => `/join/${encodeURIComponent(roomId)}`,
  social: '/social',
  /** Un onglet de Social (`social.md` § 1) ; sans lui, l'écran ouvre celui où quelque chose attend. */
  socialSection: (section: SocialSection) => `/social?tab=${section}`,
  /** Tous les défis reçus, poussés depuis l'onglet Défis. */
  receivedChallenges: '/social/challenges',
  /** Modération, pour le staff (`moderation.md`). */
  moderation: '/moderation',
  moderationPlayers: '/moderation/players',
  moderationMedia: '/moderation/media',
  moderationStorage: '/moderation/storage',
  moderationMediaObject: (key: string) => `/moderation/media/object?key=${encodeURIComponent(key)}`,
  moderationPlayer: (userId: string) => `/moderation/players/${encodeURIComponent(userId)}`,
  /** Ses signalements : à traiter par défaut, absent de l'adresse. */
  moderationPlayerReports: (userId: string, closed = false) => `/moderation/players/${encodeURIComponent(userId)}/reports${closed ? '?closed=1' : ''}`,
  /** Une page du passé d'un joueur, ouverte depuis son dossier. */
  moderationPlayerPast: (userId: string, past: PlayerPast) => `/moderation/players/${encodeURIComponent(userId)}/${past}`,
  /** Les décisions prises sur un joueur, un écran chacune. */
  moderationSuspension: (userId: string) => `/moderation/players/${encodeURIComponent(userId)}/suspension`,
  moderationReinstatement: (userId: string) => `/moderation/players/${encodeURIComponent(userId)}/reinstatement`,
  /** Donner ou retirer Premium, depuis la page Premium du dossier. */
  moderationPremiumGrant: (userId: string) => `/moderation/players/${encodeURIComponent(userId)}/premium/grant`,
  moderationPremiumRevocation: (userId: string) => `/moderation/players/${encodeURIComponent(userId)}/premium/revocation`,
  moderationReportsClosure: (userId: string) => `/moderation/players/${encodeURIComponent(userId)}/reports/closure`,
  moderationReportClosure: ({ targetUserId, threadId, reportId }: { targetUserId: string; threadId: string; reportId: string }) =>
    `/moderation/players/${encodeURIComponent(targetUserId)}/reports/${encodeURIComponent(threadId)}/${encodeURIComponent(reportId)}/closure`,
  /** Les contenus signalés comme illicites, ou ceux d'un seul sujet, ouverts depuis Mon sujet. */
  /** Lien d'une notification : le dossier du joueur que ce signalement vise le remplace. */
  moderationPlayerReport: (reportId: string) => `/moderation/reports/${encodeURIComponent(reportId)}`,
  moderationNotices: (topicId?: string) => `/moderation/notices${ofTopic(topicId)}`,
  moderationNotice: (noticeId: string, topicId?: string) => `/moderation/notices/${encodeURIComponent(noticeId)}${ofTopic(topicId)}`,
  moderationNoticeDecision: (noticeId: string, topicId?: string) => `/moderation/notices/${encodeURIComponent(noticeId)}/decision${ofTopic(topicId)}`,
  moderationBugs: '/moderation/bugs',
  moderationBug: (bugId: string) => `/moderation/bugs/${encodeURIComponent(bugId)}`,
  premium: '/premium',
  notifications: '/notifications',
  search: '/search',
} as const
