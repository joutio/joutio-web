import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PLAYER_PASTS, ROUTES } from '@/shared/routes'
import { ReceivedChallengesPage } from '@/features/challenges'
import { DevUiPage } from '@/features/dev'
import { DuelPage } from '@/features/duel'
import { OnboardingPage } from '@/features/onboarding'
import { HistoryPage } from '@/features/history'
import { HomePage } from '@/features/home'
import { NotificationsPage } from '@/features/notifications'
import { JoinPage, MatchmakingPage, QuickMatchPage, QuickMatchPresencePage, RoomChatPage, RoomPage } from '@/features/play'
import { PlayerPage, ReportPlayerPage } from '@/features/player'
import { PremiumRoute } from '@/features/premium'
import { CollectionPage, PlayedTopicsPage, ProfilePage, TitlesPage } from '@/features/profile'
import { ResultChatPage, ResultPage, ResultReportPlayerPage, ResultReportQuestionPage, ResultRewardsPage } from '@/features/result'
import { EditProfilePage } from '@/features/profile-edit'
import { AvatarEditorPage, BirthDatePage, BlockedPlayersPage, DeleteAccountPage, ReportBugPage, SettingsCategoryPage, SettingsPage } from '@/features/settings'
import { SearchPage } from '@/features/search'
import { SocialPage } from '@/features/social'
import { LeaderboardPage, ReportTopicPage, TopicPage } from '@/features/topic'
import { TopicsPage } from '@/features/topics'
import {
  CloseTopicPage,
  ModerationPage,
  MyTopicPage,
  NewQuestionEditorPage,
  NewQuestionsPage,
  NewTeamPage,
  NewTopicDescriptionPage,
  NewTopicLayout,
  NewTopicNamePage,
  NewTopicPage,
  NewTopicTitlesPage,
  QuestionEditorPage,
  QuestionReportsPage,
  QuestionsPage,
  RejectQuestionPage,
  ReportLinkPage,
  TeamPage,
  TopicDescriptionPage,
  TopicNamePage,
  TopicTitlesPage,
} from '@/features/workshop'
import { AppFrame, AuthenticatedLayout, CallbackPage, LoginRedirect, MemberOnly } from '@/features/shell'
import { LoadingScreen } from '@/shared/loading-screen'
import { PersonalRuntime } from './personal-runtime'

/** Modération, chargée à la demande : seul le staff l'ouvre. */
const moderation = () => import('@/features/moderation')

/**
 * URLs de `design/specs/platforms/web.md` § 2 ; les 13 écrans du kit (web-kit § 6) sont portés.
 */
export const router = createBrowserRouter([
  {
    element: <AppFrame />,
    children: [
      { path: '/welcome', element: <OnboardingPage /> },
      { path: '/login', element: <LoginRedirect /> },
      { path: '/callback', element: <CallbackPage /> },
      { path: '/join/:roomId', element: <JoinPage /> },
      ...(import.meta.env.DEV ? [{ path: '/dev/ui', element: <DevUiPage /> }] : []),
      {
        element: <AuthenticatedLayout />,
        children: [
          {
            element: <PersonalRuntime />,
            children: [
              { path: '/', element: <HomePage /> },
              { path: '/topics', element: <TopicsPage /> },
              { path: '/topics/:topicId', element: <TopicPage /> },
              { path: '/topics/:topicId/leaderboard', element: <LeaderboardPage /> },
              { path: '/topics/:topicId/report', element: <ReportTopicPage /> },
              {
                path: '/games/:gameId/result',
                element: <ResultPage />,
                // Posés au-dessus du résultat, qui reste monté.
                children: [
                  { path: 'rewards', element: <ResultRewardsPage /> },
                  { path: 'chat', element: <ResultChatPage /> },
                  { path: 'report-player', element: <ResultReportPlayerPage /> },
                  { path: 'report-question/:index', element: <ResultReportQuestionPage /> },
                ],
              },
              { path: '/games/:gameId', element: <DuelPage /> },
              { path: '/rooms/:roomId', element: <RoomPage />, children: [{ path: 'chat', element: <RoomChatPage /> }] },
              { path: '/play', element: <MatchmakingPage /> },
              { path: '/search', element: <SearchPage /> },
              // Un invité y voit ce qu'un compte lui apporterait.
              { path: ROUTES.social, element: <SocialPage /> },
              { path: ROUTES.me, element: <ProfilePage /> },
              // Le reste demande un compte.
              {
                element: <MemberOnly reason="play" />,
                children: [{ path: ROUTES.quickMatch, element: <QuickMatchPage />, children: [{ path: 'presence', element: <QuickMatchPresencePage /> }] }],
              },
              {
                element: <MemberOnly reason="social" />,
                children: [
                  { path: ROUTES.receivedChallenges, element: <ReceivedChallengesPage /> },
                  { path: '/players/:userId', element: <PlayerPage /> },
                  { path: '/players/:userId/report', element: <ReportPlayerPage /> },
                ],
              },
              {
                element: <MemberOnly reason="profile" />,
                children: [
                  { path: ROUTES.premium, element: <PremiumRoute /> },
                  { path: ROUTES.notifications, element: <NotificationsPage /> },
                  { path: '/me/games', element: <HistoryPage /> },
                  { path: ROUTES.myTitles, element: <TitlesPage /> },
                  { path: ROUTES.myCollection, element: <CollectionPage /> },
                  { path: '/me/streak', element: <Navigate to={`${ROUTES.me}?tab=streak`} replace /> },
                  { path: '/me/played', element: <PlayedTopicsPage /> },
                  { path: '/me/settings', element: <SettingsPage /> },
                  { path: '/me/settings/delete', element: <DeleteAccountPage /> },
                  { path: '/me/settings/privacy/blocked', element: <BlockedPlayersPage /> },
                  { path: ROUTES.reportBug, element: <ReportBugPage /> },
                  { path: '/me/settings/:page', element: <SettingsCategoryPage /> },
                  { path: '/me/settings/account/birth-date', element: <BirthDatePage /> },
                  // L'avatar se pose au-dessus du brouillon, qui reste monté.
                  { path: '/me/edit', element: <EditProfilePage />, children: [{ path: 'avatar', element: <AvatarEditorPage /> }] },
                  // Mes sujets vit dans l'onglet Création de l'Accueil (2026-11-13) : l'ancienne URL y mène.
                  { path: '/me/topics', element: <Navigate to={ROUTES.myTopics} replace /> },
                  {
                    element: <NewTopicLayout />,
                    children: [
                      { path: ROUTES.newTopic, element: <NewTopicPage /> },
                      { path: ROUTES.newTopicName, element: <NewTopicNamePage /> },
                      { path: ROUTES.newTopicDescription, element: <NewTopicDescriptionPage /> },
                      { path: ROUTES.newTopicTitles, element: <NewTopicTitlesPage /> },
                      { path: ROUTES.newTopicQuestions, element: <NewQuestionsPage /> },
                      { path: '/me/topics/new/questions/:questionKey', element: <NewQuestionEditorPage /> },
                      { path: ROUTES.newTopicTeam, element: <NewTeamPage /> },
                    ],
                  },
                  { path: '/me/topics/:topicId', element: <MyTopicPage /> },
                  { path: '/me/topics/:topicId/name', element: <TopicNamePage /> },
                  { path: '/me/topics/:topicId/description', element: <TopicDescriptionPage /> },
                  { path: '/me/topics/:topicId/titles', element: <TopicTitlesPage /> },
                  { path: '/me/topics/:topicId/closure', element: <CloseTopicPage /> },
                  { path: '/me/topics/:topicId/moderation/reject/:questionId', element: <RejectQuestionPage /> },
                  { path: '/me/topics/:topicId/questions', element: <QuestionsPage /> },
                  { path: '/me/topics/:topicId/questions/:questionId', element: <QuestionEditorPage /> },
                  { path: '/me/topics/:topicId/team', element: <TeamPage /> },
                  { path: '/me/topics/:topicId/moderation', element: <ModerationPage /> },
                  { path: '/me/topics/:topicId/reports/:questionId', element: <QuestionReportsPage /> },
                  { path: '/me/reports/:reportId', element: <ReportLinkPage /> },
                  {
                    lazy: async () => ({ Component: (await moderation()).StaffRoute }),
                    hydrateFallbackElement: <LoadingScreen />,
                    children: [
                      { path: ROUTES.moderation, lazy: async () => ({ Component: (await moderation()).ModerationHomePage }) },
                      { path: ROUTES.moderationPlayers, lazy: async () => ({ Component: (await moderation()).ModerationPlayersPage }) },
                      { path: '/moderation/players/:userId', lazy: async () => ({ Component: (await moderation()).ModerationPlayerPage }) },
                      { path: '/moderation/players/:userId/reports', lazy: async () => ({ Component: (await moderation()).ModerationPlayerReportsPage }) },
                      { path: '/moderation/players/:userId/suspension', lazy: async () => ({ Component: (await moderation()).SuspendPlayerPage }) },
                      { path: '/moderation/players/:userId/reinstatement', lazy: async () => ({ Component: (await moderation()).ReinstatePlayerPage }) },
                      { path: '/moderation/players/:userId/premium/grant', lazy: async () => ({ Component: (await moderation()).GrantPremiumPage }) },
                      { path: '/moderation/players/:userId/premium/revocation', lazy: async () => ({ Component: (await moderation()).RevokePremiumPage }) },
                      { path: '/moderation/players/:userId/reports/closure', lazy: async () => ({ Component: (await moderation()).CloseReportsPage }) },
                      { path: '/moderation/players/:userId/reports/:threadId/:reportId/closure', lazy: async () => ({ Component: (await moderation()).CloseReportsPage }) },
                      { path: ROUTES.moderationMedia, lazy: async () => ({ Component: (await moderation()).ModerationMediaPage }) },
                      { path: ROUTES.moderationStorage, lazy: async () => ({ Component: (await moderation()).ModerationStoragePage }) },
                      { path: '/moderation/media/object', lazy: async () => ({ Component: (await moderation()).ModerationMediaObjectPage }) },
                      { path: '/moderation/reports/:reportId', lazy: async () => ({ Component: (await moderation()).PlayerReportLinkPage }) },
                      { path: ROUTES.moderationBugs, lazy: async () => ({ Component: (await moderation()).BugReportsPage }) },
                      { path: '/moderation/bugs/:bugId', lazy: async () => ({ Component: (await moderation()).BugReportPage }) },
                      { path: ROUTES.moderationNotices(), lazy: async () => ({ Component: (await moderation()).ContentNoticesPage }) },
                      { path: '/moderation/notices/:noticeId', lazy: async () => ({ Component: (await moderation()).ContentNoticePage }) },
                      { path: '/moderation/notices/:noticeId/decision', lazy: async () => ({ Component: (await moderation()).DecideNoticePage }) },
                      ...PLAYER_PASTS.map((past) => ({
                        path: `/moderation/players/:userId/${past}`,
                        lazy: async () => {
                          const { ModerationPlayerPastPage } = await moderation()
                          return { element: <ModerationPlayerPastPage past={past} /> }
                        },
                      })),
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
