# AGENTS.md — joutio-web

App web joueur de Joutio (`app.joutio.com`) : le même produit que l'app mobile, porté depuis le lab
[`design/`](../../design/README.md) selon [`design/specs/web-kit.md`](../../design/specs/web-kit.md).

Lire : `../../AGENTS.md`, [`docs/frontend/`](../../docs/frontend/architecture.md), le contrat
[`docs/api/`](../../docs/api/README.md), la spec de l'écran dans `design/specs/screens/` et les règles
web (`design/specs/platforms/web.md`, `desktop.md`).

## Sources de vérité

- **Le lab fait foi** : textes, composants, comportements. Son code se **porte** (même API, mêmes
  classes, mêmes jetons) mais ne s'importe jamais (`eslint` l'interdit). En cas d'écart, on corrige
  l'app ; un manque du lab se règle d'abord dans le lab.
- **Tout changement du lab est porté ici et dans joutio-mobile dans la même tâche** (`design/AGENTS.md`, règle 10).
- **Aucun composant HTML « natif »** là où un composant Joutio existe (`window.confirm`, `<select>`, etc.). Restent
  natifs, faute de composant Joutio : le champ date (`Field type="date"`) et le sélecteur de fichiers.
- **Aucun formulaire dans une feuille** : toute saisie au clavier ou tout envoi a sa route, en `FormScreen`
  (`design/specs/components/formulaires.md`, gardé par `src/form-sheets.test.ts`). `MobileSheet` : choix, menus, Premium.
  Un contenu de feuille qui coûte (requête, longue liste) se monte dans `SheetDeferred`, des `Skeleton` à sa place :
  l'animation passe avant le réseau.
- **Enregistrer en barre basse** (pied de `FormScreen`), jamais dans la barre du haut ; contenu par langue : `FormScreen`
  `tabs`, libellés nommant la langue.
- **La barre du haut appartient à l'écran** (`design/specs/components/navigation.md`) : un écran ne compose jamais son
  en-tête. `Screen` : `title`, `back`, `actions`, `intro`, `search`, `sticky` (onglets), `header` pour un parcours
  plein écran ; `ParallaxScreen` reprend les mêmes noms. `actions` et `header` n'admettent que `BarButton` (trois au plus ;
  `scripts/check-layers.mjs`). `search` pose la loupe, qui s'étend sur toute la barre ; le bouton « Trier et filtrer » n'apparaît
  que là, le tri et le total restant en tête de liste (`ListSummary`). Sa saisie vient de `useSearchQuery` : dans l'adresse (`?q=`), ou dans
  l'entrée d'historique (`hidden`) quand elle peut porter un e-mail ; un filtre dans l'adresse la garde. Aucun filet sous la barre ni sous un bloc collé : la barre et le
  bloc collé ont le fond de l'écran, opaque : aucun flou ni voile.
- **Onglets** (`Segmented`) : le nom seul, jamais un total ; `badge` dit qu'une action y attend le joueur. Le total se lit
  en tête de page (`ListSummary`), avec le tri à droite, choisi dans `SortSheet` (`shared/sort-sheet`).
- **Actions du bas en barre basse** (`bottomBar`, `footer` de `FormScreen`), les boutons dans `BottomActions`, jamais une barre faite à la main ni
  `bottomNav`. Elle agit : ce qui ouvre un écran est une ligne de liste à chevron. Exceptions du lab : Connexion, « Aucun adversaire trouvé », page 1 du Résultat.
- **Réglages** : aucune description sur les lignes ; la valeur en cours seulement là où elle se lit d'un mot (langue, apparence,
  Compte, version). En « regular », Réglages et Modération sont des racines du rail, sans retour.
- **Domaine, données et textes** : `@joutio/client` (pin exact) : écrans
  assemblés par le serveur, actions et temps réel, brouillons et schémas de l'atelier, et
  `@joutio/client/core/i18n`. Aucune règle métier dupliquée ici : le serveur juge (droits, plafonds, gel, `actions` des
  écrans).
- **Cadre** (D16, `design/specs/platforms/desktop.md`) : plein écran sur téléphone ; `WebFrame` en iPhone Duo
  ouvert portrait (626 × 890) sur tablette en portrait, en paysage (890 × 626, filet en `outline`) dès 938 px, marque
  dans les marges dès 1 280 px. Largeur « regular » (cadre paysage, ou ≥ 700 px et paysage) décidée par `WebFrame`
  (`useRegular()`, `data-jo-regular`, variante CSS `jo-regular:`) : `BottomNav` en rail de 88 px à gauche, Résultat en
  deux volets.

## Dépendances admises

- **Exécution** :
  - `react`, `react-dom`, `react-router-dom`, `zustand` ;
  - `@tanstack/react-query` : dépendance pair de `@joutio/client` seulement, jamais importée par l'app ;
  - `zod`, `react-hook-form`, `@hookform/resolvers` (`zodResolver`) : formulaires sur les schémas de
    `@joutio/client` (`account`, `player`, `workshop`) ;
  - `@stomp/stompjs`, `@phosphor-icons/react` ;
  - `class-variance-authority`, `clsx`, `tailwind-merge` ;
  - `@fontsource-variable/geist(-mono)`, `@joutio/client` ;
  - `@dicebear/core` et `@dicebear/styles` : avatars, styles chargés à la demande ;
  - `vaul` : feuilles rendues dans la colonne, sans portail ;
  - `@use-gesture/react` : geste et vitesse au lâcher de `SwipeDeck`, sans aucun rendu ;
  - `uqr` : QR code local du partage.
- **Développement** : Vite 8, Tailwind v4, TypeScript strict, ESLint, Vitest (jsdom, Testing
  Library).
- **Exclues** (`no-restricted-imports`) : shadcn, Radix (seulement comme dépendance de Vaul), Base
  UI, framer-motion/motion, cmdk, sonner, oidc-client-ts, i18next, lucide.
- Toute nouvelle dépendance se justifie ici avant d'être ajoutée.

## Structure

```
src/
  main.tsx      polices, CSS, télémétrie, initSession puis rendu
  app/          JoutioClientProvider (cache vidé en fin de session), router, runtime personnel (pastille Social, toasts de notification)
  styles/       index.css + fichiers synchronisés du lab (ne pas éditer)
  ui/           design system porté du lab (barrel `@/ui`), rangé en atomic design : atoms/ molecules/ organisms/
                templates/, plus lib/ et site/ ; un niveau n'importe que le sien ou un niveau inférieur
                (`scripts/check-layers.mjs`, lancé par `npm run typecheck`)
  lib/          config (Zod), endpoints, api (HTTP + RFC 7807, `http` : HttpClient de la lib), session (OIDC PKCE
                maison), realtime (`createRealtime` de la lib, horloge serveur), i18n, telemetry
  shared/       routes, stores, toasts, dialogues, avatars, utilitaires
  features/<f>/ components/ hooks/ lib/ index.ts (import par le barrel uniquement)
```

Routes notables :
- `/welcome` : parcours d'entrée (connexion, « Jouer sans compte », code, puis date de naissance et CGU si le compte les demande) ;
  pour un invité, la page du compte (`?reason=`, `ROUTES.account`) : le titre dit ce qu'il voulait faire, avec un retour ;
- `/login` (alias qui relance la connexion) et `/callback` ;
- `/me/edit`, et `/me/edit/avatar` posé au-dessus (le brouillon reste monté, l'avatar s'enregistre avec le reste) ;
- `/social/challenges` : tous les défis reçus, triés et paginés, poussés depuis l'onglet Défis ;
- `/quick-match` : Jouer, ouvert par l'éclair de la barre ; `/quick-match/presence` : ma présence, posée au-dessus (Jouer reste monté,
  le joueur y est toujours présent) ;
- `/search` : recherche globale, sans barre d'onglets, ouverte par l'Accueil ou par la recherche de Sujets ou de Social (`?q=`, `state: { from }`) ;
- `/me/settings[/{account,privacy,notifications,game,help}]`, `/me/settings/privacy/blocked`, `/me/settings/help/bug` (signaler un bug) ;
- `/join/:roomId` ;
- formulaires : `/me/topics/:topicId/{name,description,titles,closure}`,
  `/me/topics/:topicId/moderation/reject/:questionId`, `/me/settings/account/birth-date`, `/topics/:topicId/report`,
  `/players/:userId/report`, `/games/:gameId/result/{report-player,report-question/:index}` (enfants du résultat, qui
  reste monté) ;
- `/me/reports/:reportId` : signalement ouvert depuis une notification, remplacé par les Signalements de sa question ;
- `/moderation`, `/moderation/players[/:userId[/{reports,suspensions,premium}]]`, et une décision par écran sous `/moderation/players/:userId/` (`suspension`, `reinstatement`, `premium/grant`, `premium/revocation` (Premium se donne et se retire ici, jamais sur mobile), `reports/closure`, `reports/:threadId/:reportId/closure`, ouvertes selon les `actions` du dossier) : staff seul, chargées à la demande ; un autre compte revient à l'Accueil ;
- `/moderation/media` (filtres et tri dans l'adresse) et `/moderation/media/object?key=` : les images stockées, staff seul ;
- `/moderation/storage` : la place qu'elles prennent, par origine puis par joueur, staff seul ;
- `/moderation/reports/:reportId` : joueur signalé ouvert depuis une notification, remplacé par son dossier ;
- `/moderation/notices[/:noticeId[/decision]]` : contenus signalés comme illicites, staff seul ; `?topic=` : ceux d'un sujet, depuis Mon sujet ;
- `/moderation/bugs[/:bugId]` : bugs signalés, staff seul ;
- `/dev/ui` : vitrine du socle, en dev seulement.

## Règles propres

- **Jetons** : `npm run sync:design` recopie du lab `tokens.generated.css`, `site.css` (→
  `design.css`), `tokens.generated.ts` et `public/brand/`. Jamais d'édition à la main.
- Aucun dossier de `public/` ne porte le nom d'une route : nginx répondrait `403` au rechargement.
- Typographie en `cqw` (relative à la colonne). Thème `data-jo-theme` sur `<html>`, posé avant le
  premier rendu (préférence `joutio-theme`). Aucun sous-arbre ne force un thème : tous les écrans suivent la
  préférence (Système, Clair, Sombre) ; sur une image, `onMedia` et `mediaScrim`.
- **Session** : OIDC Authorization Code + PKCE maison (`lib/session/oauth.ts`), client public `web`.
  - Renouvellement en single-flight (`navigator.locks`) à l'échéance, au retour d'onglet et au
    retour réseau.
  - Échec transitoire : la session reste. Échec définitif : fin de session (`expired`,
    `unknownUser`, `suspended`).
  - `401` → renouvellement puis un seul rejeu ; `401 unknownUser` et `403 accountSuspended` →
    fin de session.
- **Données** (`docs/frontend/donnees-et-etat.md`) : l'app ne touche jamais au cache. Ni `useQueryClient`, ni
  `useQuery`/`useMutation`, ni clé, ni service de lecture ou d'écriture local : uniquement les hooks d'écran et d'action
  de `@joutio/client`, l'identifiant du joueur lu dans la session (`selectUserId`). ESLint interdit
  `@tanstack/react-query`.
  - Un hook par écran (`useHomeScreen`, `useWorkshopTopicScreen`…), relu à l'ouverture, au retour sur l'onglet et sur
    un signal du fil tant qu'il est visible : `AuthenticatedLayout` monte `useRealtime()`. Une liste paginée par le serveur
    se lit par `useScreenPages` et `contentOfPages`, et finit par `FeedFooter` : `feedFooterProps(liste, pageOf)` en dit l'état et ce
    qui reste à voir, calculé là seulement. Un aperçu finit par `SeeAllRow` quand l'écran sert le total de la liste complète.
  - Le contrôle pressé charge et se désactive (`loading`), ses voisins sont désactivés ; la durée minimale vient de la
    lib (500 ms), aucun minuteur d'écran. Un dialog de
    confirmation se ferme au choix et l'attente se montre sur le contrôle d'origine (rien à rendre, `run` de l'atelier) ;
    sans contrôle d'origine (menu, sortie d'écran), il reçoit la promesse (`mutateAsync`, `confirm`, `leave`)
    (`design/specs/components/button.md` § Attente d'une action).
  - Erreurs : `toastError` (action) et `errorText` (écran en échec) de `@/shared/error`, jamais un message réseau écrit
    à la main.
  - Aucune action optimiste : le bouton attend la réponse. Toasts et navigation passent à `mutate(v, { onSuccess,
    onError })`. L'atelier enveloppe ses commandes dans `useWorkshopCommand` (une ou plusieurs actions, feuille Premium
    sur un refus de plafond). Une
    sortie d'écran (supprimer, archiver, annuler un salon) attend la réponse, spinner jusqu'au départ (`leave` de
    l'atelier).
  - Exceptions tenues ici : envoi d'images (`shared/media`, progression d'envoi) ; rafale `/api/clock` de l'horloge
    serveur (`lib/realtime/server-clock`) ; connexion identity (`useCommand` de la lib, hors du contrat typé).
  - Une notification se dit par `notificationText` (boîte et toast) ; `toastIdOf` : ceux qui cherchent une partie n'ont qu'un toast, mis à
    jour en place, et aucun quand Jouer est ouvert.
  - La coque (`useShellScreen`) porte la pastille des notifications, celle des défis reçus, la revanche reçue et les
    parties en cours. Les toasts de notification lisent `/user/queue/notifications` (`useNotificationToasts`,
    `NotificationsRuntime`).
- **Compte** : `useSessionScreen` n'est lu que sous session (`AppFrame`, `AuthenticatedLayout`, parcours d'entrée et
  `JoinPage` séparent leur partie connectée) ; `useAccountLanguage` applique la langue de l'écran de session.
- **Temps réel** : Une connexion (`lib/realtime`), fermée quand l'onglet
  est caché, reconnexion à délais croissants ; bannière `connection` (`useConnectionStatus`). Aucun écran ne s'abonne ;
  l'arène relit la partie (`refresh`) quand une transition serveur ou l'écho d'une
  réponse tarde. `PersonalRuntime` monte, sous session, les toasts de notification, celui d'un joueur suivi qui arrive
  (`ArrivalsRuntime`), le suivi d'un défi accepté
  (`AcceptedChallengeRuntime`), la revanche reçue (`RematchHost`), la feuille Premium et le bandeau « Partie en cours ». Un invité n'a que le
  bandeau, le défi accepté et la revanche.
- **Social** (`/social`) : onglets Défis, Salons, Joueurs (`?tab=` ; sans lui, `openingSection` choisit une fois). Défis et Salons lisent `useChallengeList` (`useChallengesScreen`), Joueurs
  `useSocialScreen` (`?list=` : tous, abonnements, abonnés). Pastilles : défis reçus, et défis acceptés sur Salons ; leur somme est celle de l'onglet Social. Accepter =
  `useAcceptChallenge` puis le salon que matchmaking ouvre (`useAcceptedChallengeStore.follow`, salon ouvert par
  `AcceptedChallengeRuntime`). Revanche : `useRematchRequest` (`useIssueChallenge`, puis `useSentChallenge`, échéance du
  serveur ; acceptée, suivie par `AcceptedChallengeRuntime`) ; reçue : `RematchHost` (`incomingRematch` de la coque).
- **Recherche d'adversaire** : créée au geste (`useCreateMatchmaking`), démarrée par sa page une fois les volets de
  `SearchIntro` rouverts (`useSearchStart`) ; depuis la fiche sujet et le résultat (« Nouvel adversaire »), les volets se
  ferment dès le geste (`intro`). Apparié, `VersusIntro` se ferme sur la recherche sans montrer le salon
  (`VersusTransitionHost`, `useRoomDuel`) et reste jusqu'au départ (`stays`), puis s'ouvre sur
  l'annonce de la manche 1 (`release` ; `handOver` par l'arène seulement si elle arrive en retard) ; adversaire absent ou échec, il s'ouvre sur
  « Duel abandonné » (`/play?room=`), qui lit la raison sur le salon (`duelAbortOf`, sur la partie s'il y en a une).
  Contre le robot (fiche, résultat, « S'entraîner » pendant ou après une recherche, que `useSearchStop` annule d'abord), même chemin : `startFromRoom`.
- **Jouer** (`quick-match-page`, `/quick-match`), sans barre d'onglets : présent tant que l'écran est devant (`useQuickMatchPresence`), le joueur voit ceux qui
  attendent (`useSearchesScreen`) en cartes (`useSeekerDeck`, `SwipeDeck`) ; personne : `QuickMatchEmpty` (inviter un ami dans un salon, défier un
  abonnement en ligne). `QuickMatchControls` reste collé sous la barre et ouvre Ma présence (visible ou non, mon sujet, ma carte). Choisir un joueur, ou
  être choisi (« … veut jouer avec toi »), montre l'adversaire sur la même page (`FoundMatch`, sur `MatchmakingStage`, la scène partagée avec la
  recherche), puis `startFromRoom`. Sujet `null` : au hasard, sans entraînement ni défi.
- **Éclair** (`TabNav`, `useQuickMatch`) : il clignote tant que l'alerte demandée court (`alerted`), jamais parce que le joueur est visible ; sa pastille est
  `waiting`. « Me prévenir » se règle sur le téléphone : ni réglage, ni appui long ici. La page descend de `--jo-nav-overlap` derrière la barre, et finit
  par `--jo-nav-rise` de plus, la hauteur de l'éclair : `Screen` et `ParallaxScreen` s'en chargent.
- **Invité** ([compte](../../docs/api/compte.md#jouer-sans-compte)) : un compte sans adresse (`SessionScreen.guest`). `useGuest()` (`features/me`) rend
  `undefined` pour un joueur inscrit, sinon la fonction qui ouvre la page du compte avec sa raison et retient l'écran en cours.
  - Le serveur lui ferme tout ce qui demande un compte (`403 registrationRequired`) : aucun hook de ces écrans n'est monté pour lui. Une route fermée
    se déclare sous `MemberOnly` (`app/router.tsx`) ; Social et Profil rendent `GuestTab`.
  - Un joueur affiché passe par `playerName` (« Invité ») et `playerTier` (sans cadre) ; un invité n'a pas de fiche.
  - S'inscrire envoie son jeton de renouvellement (`guestToken`, ou `keepGuest` avant Google et Facebook) : une adresse inconnue fait de l'invité ce
    compte, avec ses parties ; une adresse connue ouvre l'autre compte, et `completeLogin` ne rouvre pas une partie qui n'est pas la sienne.
- **Départ d'un duel** : même chemin depuis un salon visible (défi, lien partagé). `useRoomDuel`, et l'arène après un
  rechargement (`useDuelReady`), disent le joueur prêt une fois le « VS » en place, le duel lu et la première image
  chargée (`loadImage`) ; partie annulée faute de préparation (`PLAYERS_NOT_READY`) : « Duel abandonné ».
- **Salon** : `useRoomScreen(roomId)` (écran ordinaire) et `useRoomPresence(roomId)`
  (entre et sort ; `refusal`, « Réessayer » = `retry`) ; relance de l'absent sur `reminderState` ;
  départ annoncé par `useRoomStart` (bouton d'annulation à décompte pour les deux joueurs, lancé quand `RoomPlayers` a fini de jouer l'arrivée : `onReady`).
- **Chat de partie** (`features/chat`) : `useChat` donne au salon et au résultat le bouton de la barre, les bulles, Interagir et sa feuille ; `ChatScreen` est
  le fil. Routes enfants `/rooms/:roomId/chat` et `/games/:gameId/result/chat`, posées au-dessus de l'écran, qui reste monté : le joueur y
  est toujours présent. `RoomPage` ferme le chat quand `chat` redevient nul, et ne lance la partie qu'ensuite.
- **Lien partagé** : sans session, « Jouer sans compte » crée l'invité et le mène droit au salon ; « J'ai déjà un compte » revient sur
  `/join/{roomId}` (`returnTo`).
- **Notifications** : uniquement dans l'app (boîte, cloche, toasts du flux personnel). Pas de Web Push, pas de Service
  Worker.
- **Langue** : français par défaut tant que la langue de l'écran de session est inconnue. Ajouter une clé :
  1. l'ajouter dans `@joutio/client` (FR et EN) ;
  2. publier ;
  3. l'utiliser ici.
- Pas de publicité ni d'`AdSlot` tant qu'aucune régie n'est branchée.

## Configuration

`VITE_API_URL` (le serveur ; le WebSocket en dérive : `ws(s)://…/ws`),
`VITE_OIDC_AUTHORITY`, `VITE_OIDC_CLIENT_ID` (`web`), `VITE_OIDC_REDIRECT_URI` (défaut
`origin/callback`). Elles sont inlinées au build de l'image.

## Commandes

```bash
npm ci                 # jeton GitHub Packages requis pour @joutio (.npmrc)
npm run dev            # http://localhost:5175 (port fixe : le lab tient 5173)
npm run typecheck && npm run lint && npm test && npm run build
npm run sync:design    # après une évolution des jetons ou visuels du lab
```

CI `ci.yml` sur les PR ; `release.yml` part de `main` (semantic-release, image nginx, Image Updater).
