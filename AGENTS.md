# mLogistic - Agent File

Appli Android (APK via Capacitor) qui simplifie la logistique Marmelab de
Julien : saisie quotidienne de la présence au bureau dans le Google Sheet
partagé (et création de l'onglet du mois suivant, qu'il administre), tableau
des trajets vélo déduit de la présence, récap vélo envoyé sur Discord.
Connexion avec le compte Google Marmelab. Interface en français, mobile
d'abord (portrait, tactile). Statut : jalons 1 à 3 faits (connexion, présence, administration), jalon 4 fait (vélo : saisie et clôture), jalon 5 fait (récap Discord, rappels réglables), jalon 6 fait (arrivée au bureau détectée).

## Feuille de route

1. Squelette et connexion Google (fait).
2. Présence : saisie du jour et du mois sur la ligne de l'utilisateur (fait).
3. Administration : onglet du mois suivant, fichier de la nouvelle année (fait).
4. Vélo : jours pré-cochés depuis la présence, clôture du mois, historique (fait).
5. Discord : image de l'onglet historisé et résumé, partagés à la clôture ou à la demande ; rappels réglables (fait).
6. Automatisation : IP publique fixe du bureau vérifiée en arrière-plan, notification à valider (fait).

Règles métier et structure des deux classeurs : [docs/sheets.md](./docs/sheets.md).

## Stack

React 19 + TypeScript strict, Vite (port 4250, `base: './'`), Tailwind v4 (sans
config JS), Capacitor 8 (`@capacitor/app` pour le bouton retour d'Android, `@capacitor/local-notifications`), `@capgo/capacitor-social-login` (Google, Credential
Manager sur Android), Vitest + Testing Library, Playwright, Prettier / ESLint /
Knip. Node : version du `.nvmrc` (le Makefile refuse une autre version).

## Architecture

```
src/
├── App.tsx            # Chargement, connexion, puis l'écran de la route
├── paths.ts, routes.ts # Navigation par hash (lib/useHashPath.ts) ; l'app travaille sur le nom de la route (bike : /velo)
│                      # ; ScreenTransition fait glisser les écrans selon routeDepth
├── config.ts          # Client OAuth web (VITE_GOOGLE_WEB_CLIENT_ID dans .env), domaine, scopes
├── theme.css          # Jetons de couleur sémantiques (seule source de couleurs), sombres puis clairs
│                      #   (`data-theme` posé par lib/theme.ts)
├── lib/               # Utilitaires génériques, sans logique métier
│   ├── google/        # API Google : client.ts (appel, erreurs en français), values.ts (cellules, A1),
│   │                  #   tabs.ts (onglets, règles de couleur), drive.ts (copie, partages, corbeille),
│   │                  #   spreadsheetId.ts (ID et liens), appData.ts (dossier caché de l'app dans Drive)
│   ├── useAsync.ts    # Chargement par clé, cache partagé optionnel, erreurs « réglages » ou « réessayer »
│   ├── errors.ts      # SetupError (à corriger dans les réglages) et isSetupError
│   ├── calendar.ts    # Noms des mois, Pâques, jours fériés français ; holidaysApi.ts (calendrier officiel)
│   ├── dates.ts       # Jours 'YYYY-MM-DD', dates des Sheets (numéros de série), semaines, format français
│   ├── text.ts        # Comparaison de noms (casse, accents, espaces), majuscule initiale
│   ├── officeWatch.ts # Pont vers la vérification du bureau en arrière-plan (plugin natif OfficeWatch)
│   ├── phoneSettings.ts # Ce que le téléphone permet à la vérification en arrière-plan (plugin natif PhoneSettings)
│   ├── discord.ts     # Partage vers Discord (plugin natif DiscordShare ; téléchargement dans un navigateur)
│   └── storage.ts, useHashPath.ts, leaveGuard.ts, androidBack.ts, motion.ts, publicIp.ts
├── features/auth/     # Connexion Google (API publique : index.ts)
│   ├── googleAuth.ts  # Seul code qui parle au plugin ; profil gardé dans localStorage
│   ├── authContext.ts, AuthProvider.tsx, LoginScreen.tsx
├── features/bike/     # Trajets vélo (API publique : index.ts)
│   ├── calculs.ts     # Onglet Calculs : mois, x par jour, totaux ; colonne à écrire, bascule (pur)
│   ├── history.ts     # Onglets Historique : titres, mois à remplir, archivage de Calculs (pur)
│   ├── useRideEditing.ts # État de la saisie : cases, resynchro, reprise de la présence
│   ├── suggest.ts     # Présence vers vélo : P = trajet, S = à décider (pur)
│   ├── bikeApi.ts, useBikeMonth.ts # Lecture, mise à jour (avec bascule de Calculs), clôture du mois
│   ├── recap.ts       # Récap d'un mois clôturé depuis son Historique ; message, résumé toujours dessous (pur)
│   ├── recapImage.ts, useRecapShare.ts # Image du récap (canvas), partage vers Discord
│   ├── RecapPreview.tsx # Aperçu du message dans les réglages (exemple de chiffres)
│   └── BikeCard.tsx (accueil), BikeScreen.tsx (/velo), BikeMonthEditor.tsx
├── features/office/   # Arrivée au bureau (API publique : index.ts) : useOfficeSightings (bureau vu ce matin, cet
│                      #   après-midi : maintenant ou en arrière-plan), useOfficeWatchSync (réglages vers Android, dans App)
├── components/calendar/ # Commun aux écrans de mois : MonthNav, WeekList (semaines en blocs, fériés, jour actuel centré), DayLabel
├── features/settings/ # Réglages gardés sur le téléphone (API publique : index.ts)
│   ├── settings.ts    # Type, valeurs par défaut, lecture/écriture, validation, ID d'un Sheet depuis son URL
│   ├── useSettings.ts # Store partagé par tous les écrans (useSyncExternalStore)
│   ├── PresenceSheetsField.tsx, OfficeIpsField.tsx, SettingsSection.tsx
│   ├── DiscordSection.tsx (message du récap et aperçu), NotificationsSection.tsx, ReminderField.tsx
│   └── SettingsScreen.tsx # Sections Présence, Vélo, Discord, Notifications, Bureau Marmelab, Compte ; Enregistrer fixé en bas
├── features/presence/ # Saisie dans le Sheet de présence (API publique : index.ts)
│   ├── codes.ts       # Codes P/T/A/D/S, demi-journées, lecture et écriture d'une cellule (pur)
│   ├── month.ts       # Onglet du mois, ligne de la personne, cellule de chaque jour (pur)
│   ├── presenceApi.ts # Lecture d’un mois (avec le lien de son onglet), écriture d’un jour (nom revérifié avant)
│   ├── usePresenceMonth.ts # Sur useAsync, cache des mois partagé entre écrans ; écriture optimiste
│   ├── TodayCard.tsx (accueil), MonthScreen.tsx (/presence, semaines en blocs, fériés grisés), DayPicker.tsx
│   ├── DayPickerRow.tsx (un jour, sa pastille, son choix dépliable), MonthDayRow.tsx (une ligne du mois)
│   ├── brush.ts et BrushPicker.tsx (code rapide)
│   ├── rhythm.ts (semaine type vers jours à écrire, pur), RhythmField.tsx (réglage), RhythmBanner.tsx (accueil)
│   ├── officeSuggestion.ts (pur), OfficeBanner.tsx, ignoredSuggestions.ts # Propositions du bureau
│   └── admin/         # Administration du classeur : nextMonth.ts (plan et requêtes, pur), nextMonthApi.ts,
│                      #   monthReminder.ts (rappel, pur), adminAlert.ts (pastille du logo), leavers.ts (départs, pur),
│                      #   buildMonth.ts (un onglet de mois depuis un autre), newYearApi.ts,
│                      #   checks.ts, colors.ts (vérification et réparation, purs),
│                      #   AdminCard.tsx, CreatedMonthPanel.tsx, CheckList.tsx, LeaversPicker.tsx,
│                      #   OwnershipTransfer.tsx
└── components/{ui,home}/ # ui : briques communes ; buttonStyles.ts et controlStyles.ts pour l'allure des boutons et champs
tests/{unit,component,e2e}/ # e2e/readme.spec.ts : captures du README (`make screenshots`, docs/images/)
android/               # Projet natif Capacitor (versionné)
apps-script/           # Script Apps Script (images du nouveau mois) et sa procédure d'installation
```

### Réglages

Sheets de présence (un par année, `presenceSheets` ; sous chaque lien, le titre
du classeur (`readTitle`, API Sheets) pour vérifier que c'est le bon, `SheetUrlField` ; l'app prend celui de
l'année affichée, `presenceSheetFor` ; l'ancienne URL unique devient celle de
l'année en cours à la lecture), nom de l'utilisateur tel qu'écrit en colonne A
(vide : son nom Google), semaine type (`weekRhythm`, du lundi au vendredi,
chaque jour écrit comme dans le Sheet ; `RhythmField` de la présence passé par
`App`, comme l'aperçu du récap), Sheet vélo (URL), IP publiques du bureau (box
principale et de secours : l'IP actuelle, lue sur ipify via `lib/publicIp.ts`,
s'ajoute d'un bouton, une autre se saisit), message du récap vélo (vide : message par
défaut ; le résumé (« Trajets vélo d'octobre 2026 » en gras, « Julien Mattiussi (17 jours) »
en petit, puis en bloc de code la ligne à recopier « Julien MATTIUSSI: 78,2km
soit 19,55euros », `formatClaim`) est
toujours ajouté dessous ;
aperçu dans les réglages, `RecapPreview` du vélo passé par `App` pour éviter
une dépendance circulaire), section Notifications :
arrivée au bureau (chaque jour), clôture vélo, onglet du mois suivant
(administrateur seulement), chacune activée ou non ; pour les deux rappels,
jour (dernier du mois ou N jours avant) et heure (`ReminderField`), section
Affichage : thème clair, sombre ou comme le téléphone (`DisplaySection`,
appliqué par `useThemeSync` dans `App`). Gardés dans `localStorage`
(`mlogistic.settings`, et `mlogistic.settings.savedAt`) et recopiés dans le
dossier caché de l'app dans Drive (`settings.json`, `settingsSync.ts`, scope
`drive.appdata`, que le scope Drive complet n'ouvre pas) : vérifié à la
connexion et après chaque enregistrement (pas au retour dans l'app : les écrans
Google d'Android la font passer en arrière-plan à chaque connexion), la copie la
plus récente gagne (`syncAction`). Une réinstallation ou la version web
retrouvent donc tout. L'écran des réglages prend une copie arrivée de Drive
tant que rien n'y est modifié. État affiché dans Compte (une session
antérieure au scope : « Reconnecte-toi »). Ajouter une option : un champ
dans `Settings`, sa valeur par défaut dans `DEFAULT_SETTINGS` (les réglages
déjà enregistrés la reçoivent à la lecture), son champ dans `SettingsScreen`.
L'accueil invite à compléter les réglages tant que les deux Sheets manquent.
Rien n'est gardé avant **Enregistrer** : quitter les réglages (flèche retour
ou bouton retour d'Android) avec des changements demande confirmation
(`useLeaveGuard`, `lib/leaveGuard.ts`, vérifié avant la navigation ;
`lib/androidBack.ts` reprend la main sur le bouton retour d'Android).

### Présence

- Accueil, sous le choix du jour : le mois en cours tel que le récap des
  congés à valider le comptera (`monthTally`, pur) : jours `A` (demi-journée
  à 0,5) et jours ouvrés encore vides du mois entier.
- Saisie : journée entière par défaut ; le mode « Matin / après-midi » s'ouvre
  à la demande (ou seul sur une demi-journée déjà saisie) et n'écrit qu'une
  fois les deux moitiés choisies. Codes écrits en majuscules, en RAW.
- Vue du mois, saisie rapide : un code rapide en haut à droite (`BrushPicker`,
  le dernier code choisi dans la vue, P au départ, gardé sur le téléphone,
  `brush.ts`). Toucher la pastille d'une ligne y écrit ce code sans la
  déplier ; toucher le reste de la ligne la déplie ; elle se replie dès la journée complète
  (journée entière ou les deux demi-journées). En bas de la liste, « Effacer tout le mois »
  vide les jours saisis, après confirmation, en une requête. La pastille vide à côté
  du nom du mois écrit le code sur tous les jours ouvrés vides, après
  confirmation, en une requête (`savePresenceDays`, `writeCells` :
  `values:batchUpdate` ; une valeur par jour).
- Semaine type (réglage, rien tant qu'aucun jour n'y est rempli) : elle remplit
  les jours ouvrés **vides à partir d'aujourd'hui** (`rhythmPlan`, pur), jamais
  un jour déjà saisi ni un jour passé, jamais seule : sur l'accueil, un encart
  liste les jours de la semaine qu'elle remplirait et « Appliquer ma semaine
  type » les écrit ; dans la vue du mois, le même bouton sous le nom du mois, après
  confirmation, pour le reste du mois affiché. Une semaine à cheval sur deux
  mois : l'accueil ne remplit que le mois en cours. La détection du bureau
  corrige ensuite les exceptions (un `P` prérempli sans passage au bureau).
- Couleurs des codes : celles de la mise en forme conditionnelle du Sheet
  (jetons `--code-*` de `theme.css`, `codeColors.ts`), mêmes dans les deux
  thèmes ; texte et bordure dans la couleur d'un code : `--code-*-ink`
  (plus foncé en thème clair). Boutons non choisis :
  lettre et bordure en couleur ; bouton choisi en
  couleur pleine ; pastille de la vue mois aussi, en deux couleurs pour une
  demi-journée (`CodeBadge`). La lettre reste toujours affichée.
- Avant chaque écriture, le nom en colonne A de la ligne lue est revérifié :
  le Sheet est partagé, une ligne a pu être insérée depuis la lecture.
- Un onglet dont les dates ne sont pas du mois et de l'année demandés est
  refusé (le classeur de l'an passé encore dans les réglages, par exemple).
- Erreurs : celles que l'utilisateur corrige dans les réglages (`SetupError`,
  Sheet absent, nom introuvable, 403/404) proposent « Ouvrir les réglages »,
  les autres « Réessayer » (`components/ui/LoadMessage`). Une écriture
  refusée propose « Recharger ».

### Administration du classeur de présence

- Réservée aux e-mails de `VITE_ADMIN_EMAILS` (`.env.local`, non versionné :
  l'adresse ne doit pas finir dans le dépôt ; `isAdmin` dans `features/auth`).
  Seul un APK construit en local (`make apk`, qui embarque `.env.local`) montre
  l'administration ; celui du workflow de release non, sauf secret de dépôt.
- Mois suivant : le dernier mois du classeur de l'année est dupliqué en tête,
  renommé (`Aout` sans accent, comme l'équipe), `B1` = le 1er du mois, la
  saisie de chaque personne vidée, les colonnes des jours du mois affichées
  et celles d'après le dernier jour masquées (comme l'équipe le fait à la main), en un seul `batchUpdate` (tout ou rien ;
  l'ID du nouvel onglet est choisi par l'app pour tout faire dans le lot).
  Le plan est refait juste avant d'écrire. Confirmation demandée.
- Images posées sur les cellules : invisibles pour l'API Sheets, la copie
  les emporte. Le script Apps Script du dépôt (`apps-script/`, installation
  dans le README du projet, ID de déploiement dans `VITE_APPS_SCRIPT_DEPLOYMENT_ID`) les supprime toutes du
  nouvel onglet, appelé par l'API Apps Script (`lib/google/appsScript.ts`,
  `lib/tabImages.ts` ; configuration Google complète dans le README). Sans script (ou s'il échoue), l'app rappelle de les
  retirer et propose d'ouvrir l'onglet dans Google Sheets (`tabUrl`). Une
  vue web intégrée n'est pas possible : Google y bloque la connexion.
- Vérification et réparation (`checks.ts`, pur ; `colors.ts`) : un second
  lot, après relecture du nouvel onglet, répare ce qui peut l'être et le dit
  (« Réparé : ... ») : lignes vides entre les personnes supprimées, ligne des
  dates réécrite (1er en valeur, puis `=B1+1`... sans séparateur, lisibles
  dans toute langue), ligne `O`/`F` corrigée case par case (week-ends et
  `JOURS-FERIES`), couleurs des codes remises au propre si elles ont dérivé
  (règle manquante ou ne couvrant plus tout le bloc des personnes ; une règle
  qui va plus loin, toute la feuille par exemple, est saine). Seules les
  règles P/T/A/D/non vide sont remplacées, sur le bloc des personnes seul. La
  légende sous le tableau reçoit à chaque création une couleur de fond fixe,
  pas conditionnelle (`legendFill` : P/T/A/D à leur couleur, S et `*` en jaune ;
  `findLegend` : sous le bloc, la cellule qui ne contient que ce code). Une
  formule relative n'atteignait pas ces cellules isolées, que Sheets laissait
  blanches ;
  cadres retracés autour
  des jours `O` (lignes des personnes et « Présents au bureau »). Ce qui ne se
  répare pas sûrement est signalé (« À vérifier : ... » : totaux qui ne
  couvrent pas toutes les personnes, onglet `JOURS-FERIES` absent). Si ce lot
  échoue, l'onglet reste créé et l'app le dit.
- Après création : ouvrir l'onglet dans Sheets pour vérifier de visu, puis
  **Annuler la création** (supprime l'onglet) si besoin.
- Lecture des personnes (`peopleBlock`) : de la ligne 4 à « Présents au
  bureau », lignes vides sautées (sans elle : jusqu'à deux lignes vides) ;
  seul le nouvel onglet est réparé, les onglets existants ne sont pas touchés.
- Départs : après la création, l'app propose (cochées) les personnes dont la
  dernière saisie du mois copié précède de plus de 7 jours celle de l'équipe,
  ou sans saisie (`leavers.ts` ; comparé à l'équipe, pas à la fin du mois, que
  personne n'a encore remplie). Les retirer supprime leurs lignes du nouvel
  onglet seulement (`removePeople`, noms relus avant, du bas vers le haut).
- `B1` reçoit la date du 1er du mois comme valeur (numéro de série), pas
  `=date(...)` : l'API lit les formules dans la langue du classeur (`;` en
  français).
- Rappel : tant que l'onglet du mois suivant manque, une notification non
  balayable (`lib/notifications.ts`, `@capacitor/local-notifications`, icône
  `drawable/ic_stat_mlogistic.xml`) part au moment réglé (par défaut 5 jours
  avant la fin du mois à 9 h ; `dueThisMonth`), ou jamais si désactivé (tout de suite si c'est passé) ; elle met le point sur l'icône de l'app.
  Une pastille rouge l'accompagne dans la carte Administration et sur le logo
  de l'accueil (`adminAlert.ts` : la carte lève l'alerte, l'en-tête la lit). Programmé ou
  retiré à chaque lecture du classeur par la carte (`monthReminder.ts`) : un
  onglet créé ailleurs ne retire la notification qu'à la prochaine ouverture.
- Nouvelle année (`newYearApi.ts`) : quand Décembre est le dernier mois, le
  classeur est copié via Drive (même dossier, même Drive partagé s'il y en a
  un, nom avec l'année suivante ; dans le Drive de l'utilisateur si le dossier
  lui est caché). L'utilisateur devient propriétaire de la copie (le classeur
  officiel appartient à quelqu'un d'autre). Hors Drive partagé, ses partages
  sont recopiés sans e-mail (propriétaire → éditeur) ; s'ils sont illisibles,
  la création continue et le compte rendu le dit. On n'y garde que
  `JOURS-FERIES`, réécrit pour l'année (dates du calendrier officiel
  `calendrier.api.gouv.fr`, `lib/holidaysApi.ts`, calcul local en secours,
  lundi de Pentecôte « plus férié »), et un Janvier construit depuis Décembre
  comme un mois ordinaire (`buildMonth.ts` : réparations et départs compris).
  Les images de `JOURS-FERIES` (celles de l'an passé) sont aussi retirées par
  le script Apps Script.
  Le nouveau Janvier naît sous un nom provisoire (l'ancien Janvier est encore
  là dans le lot), renommé à la fin du même lot. Si quoi que ce soit échoue
  après la copie, elle part à la corbeille.
  Le classeur est ajouté aux réglages ; l'annulation le met à la corbeille et
  l'en retire. Un classeur de l'année suivante présent dans les réglages mais
  supprimé de Drive (ou à la corbeille) est détecté (`fileExists`) : la
  création est de nouveau proposée et remplace l'entrée. Si le classeur de
  l'an passé appartenait à quelqu'un d'autre,
  un bouton lui transfère la propriété du nouveau (`transferOwnership`,
  immédiat dans un même Workspace ; l'utilisateur reste éditeur), puis
  Discord s'ouvre avec « Le planning du bureau AAAA a été créé : lien »
  (partage texte de `lib/discord.ts`, conversation choisie par l'utilisateur ;
  un bouton le rouvre). Après un
  transfert, l'annulation n'est plus proposée (seul le propriétaire peut
  mettre à la corbeille). Rappel et pastilles à partir du 26 décembre.

### Vélo

- Mois affiché : **le mois après le dernier `Historique`** (`monthToFill` ;
  celui de `Calculs` sans Historique), pas la date du jour. La présence en
  regard (cache partagé de la présence) :
  « Présence » (nom accessible « Reprendre la présence ») relit d'abord la présence dans le Sheet (`refresh`
  de `useAsync` : elle a pu changer ailleurs), puis coche chaque jour `P` (demi-journée comprise),
  décoche les autres, laisse les `S` tels quels (« à décider »). Les totaux
  suivent en direct (km par jour `G4`, tarif `C8`).
- « Mettre à jour » (nom accessible « Mettre à jour le Sheet vélo ») écrit toute la colonne `S14:S44` d'un coup
  (`rideRequest` : `x`, ou case **vraiment vidée** ; jamais une chaîne vide,
  que `COUNTA` compterait), jamais au-delà du dernier jour du mois (ligne 44).
  Si le total du classeur (`S4`) ne correspond pas à ses `x`, l'écran le dit
  et la mise à jour reste possible pour le remettre d'aplomb. L'accueil
  compte les trajets depuis les `x`, pas depuis les totaux du classeur. Quitter
  avec des changements non écrits demande confirmation.
- `Calculs` encore sur un mois précédent : l'écran dit seulement « à mettre à
  jour » (le détail technique n'aide pas l'utilisateur) ; la mise à jour archive ce mois s'il n'a pas d'Historique, bascule `Calculs` (`Q12`,
  `S12`) et écrit les trajets, en un seul lot (`saveMonth`).
- « Clôturer » (même avant la fin du mois, `closeMonth`) : écrit les
  trajets, puis crée `Historique MM-YYYY` (copie du dernier Historique pour sa
  mise en forme, formats des cellules repris de `Calculs`, placée juste après `Calculs`, valeurs de `Calculs!P4:S44` en
  `A1:D41`) ou le met à jour s'il existe, et passe `Calculs` au mois suivant,
  vidé. L'écran suit (le mois après le nouvel Historique). Les images d'un
  Historique créé sont retirées (`lib/tabImages.ts`).
- Récap Discord, juste après la clôture ou avec « Partager <mois> sur
  Discord » (dernier Historique) : l'Historique relu (`readRecap`), dessiné
  par l'app en PNG (`recapImage`, toujours clair ; Sheets n'exporte pas un
  onglet en image), puis confié à Discord avec le message des réglages
  (`lib/discord.ts`). Sur Android, le plugin natif `DiscordSharePlugin.java`
  (enregistré dans `MainActivity`) ouvre directement l'écran de partage de
  Discord, où l'utilisateur choisit la conversation. Pas de présélection :
  Discord publie bien ses conversations comme raccourcis de partage Android
  (ID = ID de la conversation), mais son activité de partage ignore cet ID
  (`EXTRA_SHORTCUT_ID`) quand une autre app l'appelle : vérifié sur téléphone,
  puis dans son APK. Ne pas réessayer. Sans Discord installé : menu de partage
  d'Android. Dans un navigateur : image téléchargée, message copié.
  L'envoi reste fait par l'utilisateur, dans Discord, depuis son compte :
  un bot a été essayé puis retiré (la destinataire trie les réponses par
  expéditeur ; un bot commun à tous lui retirerait ce repère).
- Rappel de clôture (`closingReminder.ts`) : tant que le mois à remplir n'est
  pas clôturé, notification non balayable au moment réglé (par défaut le
  dernier jour du mois à 17 h), tout de suite si c'est passé ou si un mois
  précédent est encore ouvert. Programmé ou retiré à chaque lecture du Sheet
  vélo (`useBikeMonth`) : la clôture le retire.
- En haut, une alerte (une ligne) compte les jours qui ne correspondent pas à
  la présence, chacun marqué « ≠ présence » dans la liste (`mismatches` : `P` non coché, `T`/`A`/`D` coché ; jamais les `S`). Sous les
  boutons : « Le Sheet vélo est à jour » ou le nombre de jours à écrire. Une
  relecture du Sheet en arrière-plan ne touche pas les coches en cours.

### Arrivée au bureau

- Le téléphone vu sur une IP du bureau (`isOfficeIp`), par la vérification
  en arrière-plan ou à l'ouverture de l'app (ipify), est noté pour le matin
  (avant 13 h) ou l'après-midi (`useOfficeSightings`).
- `officeSuggestion` (`features/presence/officeSuggestion.ts`, pur) en tire
  la proposition pour le jour ouvré, affichée par `OfficeBanner` :
  - rien de saisi : vu le matin seulement, journée entière tant que la
    matinée dure, puis matin seul ; vu l'après-midi seulement, l'après-midi ;
    les deux, la journée. Journée : « Je suis au bureau ». Demi-journée : le
    choix du jour s'ouvre en mode demi-journée, la moitié vue déjà sur
    Présentiel (`preset` de `DayPicker`), l'autre à choisir ;
  - déjà saisi : une moitié vue au bureau mais pas en Présentiel le devient
    (« Présentiel cet après-midi ») ; à partir de 18 h, un après-midi en
    Présentiel jamais vu au bureau devient Télétravail, seulement si la
    vérification en arrière-plan tourne (sinon ne pas être vu ne prouve
    rien) ; une journée vide jamais vue au bureau, à partir de 18 h et aux
    mêmes conditions, devient Télétravail (« Télétravail aujourd'hui »). Bouton « Ignorer », retenu pour la journée sur le téléphone
    (`ignoredSuggestions.ts`) ; une valeur tapée à la main n'est pas touchée.
- La notification a un bouton quand la réponse tient en un tap (« Saisir
  Présentiel », « Passer en Présentiel », « Télétravail l'après-midi »,
  « Saisir Télétravail » ; pas
  pour un après-midi vide, le matin restant à choisir) : il ouvre l'app sur
  `mlogistic://office/accept?date=&from=&to=` (`onAcceptRequest`,
  `acceptRequest.ts`), qui va à l'accueil et écrit aussitôt ce que la
  notification proposait (`to`), si le jour est encore tel qu'elle l'a vu
  (`from`, `acceptedValue`) : entre la notification et le tap, la proposition
  de l'app a pu changer (une notification du matin touchée après 13 h).
- N'importe quelle app du téléphone peut ouvrir la nôtre sur un tel lien : il
  porte donc une clé aléatoire à usage unique (`key`), tirée et gardée par
  Android à chaque notification (`OfficePrefs.newAcceptKey`), vérifiée avant
  d'écrire (`takeAcceptKey`). Tout nouveau lien qui agit doit faire de même.
- Le mois lu est confié à Android (`tellWatchDays`, jour par jour et
  demi-journée par demi-journée, `?` pour l'illisible ; `OfficePrefs` garde
  les jours à venir), qui retire alors sa notification : un mois saisi
  d'avance vaut même un jour où l'app n'est pas ouverte (sans ça, pas de
  « Pas vu au bureau » le soir, Android ignorant le `P` du jour).
- En arrière-plan (Android seulement, `android/.../office/`) : un travail
  WorkManager périodique (15 min, le minimum d'Android ; avec réseau), les
  jours de semaine de 8 h à 18 h 59, note où le téléphone est vu et applique
  les mêmes règles au jour tel que l'app l'a lu en dernier : arrivée dans une moitié
  pas en Présentiel (« Au bureau aujourd'hui / ce matin / cet après-midi
  ? »), puis à 18 h l'après-midi jamais vu (« Pas vu au bureau cet
  après-midi ») ou la journée vide jamais vue (« Pas vu au bureau
  aujourd'hui », bouton « Saisir Télétravail » ; seulement un jour que l'app a
  lu vide, pas un jour qu'elle n'a jamais transmis), chaque notification au plus une fois par jour ; la toucher
  ouvre l'app. Rien n'est écrit dans le Sheet depuis l'arrière-plan. Les IP,
  le jour et ce qui a été vu ou notifié sont dans les SharedPreferences
  (`OfficePrefs`), les IP recopiées par `useOfficeWatchSync` à chaque
  changement de réglage. Règles, comparaison d'IP et heures (13 h, 18 h)
  existent en Java et en TypeScript (doublon assumé ; les tests portent sur
  le TypeScript). Jours fériés non exclus.
- Réglages, sous « Arrivée au bureau » : « Ce téléphone » (`PhoneChecklist`,
  plugin `PhoneSettingsPlugin.java`) dit si les notifications sont autorisées,
  si l'app échappe à l'optimisation de batterie et si l'arrière-plan est
  restreint, chaque problème avec son bouton (fenêtre système d'exemption de
  batterie, permission `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`). Relu au retour
  dans l'app. Les économiseurs de batterie propres aux fabricants (vu sur un
  Xiaomi : sans « Aucune restriction », aucune notification ; Samsung, Oppo
  en ont aussi) ne se lisent pas : un conseil générique, sur tout téléphone,
  et l'écran d'infos de l'app.

### Connexion Google

- Seuls les comptes `@marmelab.com` passent : filtre `hostedDomain` du plugin
  sur Android, puis vérification de l'e-mail (déconnexion sinon).
- Scopes Sheets et `drive.appdata` demandés dès la connexion (`config.ts`). Le
  Drive complet s'y ajoute seulement dans un build avec administration
  (`VITE_ADMIN_EMAILS`) : seule la nouvelle année s'en sert. Ne rien écrire
  hors de `admin/` qui en ait besoin. Sur Android,
  des scopes en plus du profil exigent la `MainActivity` modifiée
  (`ModifiedMainActivityForSocialLoginPlugin`, qui relaie `onActivityResult`) :
  ne pas la remettre en `BridgeActivity` simple.
- Projet Google Cloud du Workspace Marmelab, écran de consentement
  « Interne » (pas de vérification Google), deux clients OAuth : « Web »
  (son ID va dans `.env`, il sert aussi de serverClientId sur Android) et
  « Android » (package `dev.yavadeus.mlogistic` + SHA-1 de la clé de
  release, hors dépôt).
- Dans le navigateur (`make start`), le plugin ouvre une fenêtre Google qui
  revient sur la page : le client Web déclare l'origine
  `http://localhost:4250` et l'URI de redirection `http://localhost:4250/`
  (avec le `/`, sinon `redirect_uri_mismatch`). L'APK n'en a pas besoin.
- Les jetons Google durent une heure et le plugin déconnecte sur un jeton
  expiré : sur Android, `refresh()` les renouvelle en silence avant toute
  vérification ou appel d'API (`renewOnNative`). Le plugin web ne sait pas
  renouveler : dans le navigateur, il faut se reconnecter au bout d'une heure.
- Les écrans obtiennent un jeton par `useAuth().getToken()`, qui renvoie à
  l'écran de connexion (avec un message) quand la session est finie.
  Un refus de Google (401) sur n'importe quel appel fait de même
  (`onUnauthorized` de `lib/google/client.ts`, écouté par `AuthProvider`) :
  jamais une erreur sans bouton pour se reconnecter.
- Déconnexion : dans le navigateur, la session du plugin est seulement
  oubliée (sa clé de `localStorage`) ; son `logout` révoque le jeton, donc
  l'autorisation de l'app, et le téléphone gardait alors en cache Android un
  jeton mort, servi à chaque connexion (« Session Google expirée » sans fin).
  Sur Android, un jeton tout juste reçu que Google refuse (`tokeninfo`) est
  retiré de ce cache (`GoogleTokenPlugin.java`, `GoogleAuthUtil.clearToken`)
  et la connexion relancée : le choix du compte peut s'afficher deux fois.
- Le client web n'est pas un secret (il finit dans l'APK) : `.env` est versionné.

## Contraintes

- Appels réseau uniquement vers les API Google (et ipify, aussi depuis
  l'arrière-plan ; calendrier officiel).
  Discord est atteint par le partage Android, pas par le réseau. Pas de
  serveur à nous.
- Écriture dans un Sheet partagé : toujours au premier plan, après action ou
  validation de l'utilisateur, jamais en silence depuis l'arrière-plan.
- CSP posée au build (`vite.config.ts`) : une nouvelle API à appeler s'ajoute à
  son `connect-src`, sinon l'appel est bloqué (pas sous `make start`).
- Rien de l'app n'est sauvegardé par Android (`allowBackup`,
  `data_extraction_rules.xml`) ; `FileProvider` ne prête que `cache/share`.
  Le plugin de connexion n'embarque que Google (`capacitor.config.ts`).
- Alias `@/` pour les imports internes, jamais de `../../`.
- Couleurs : jetons sémantiques de `theme.css` uniquement, jamais en dur. Un
  jeton nouveau a sa valeur dans les deux thèmes. Les e2e et les captures du
  README sont en sombre (`colorScheme` de Playwright).
- Mobile : tout tient à l'écran en portrait, cibles tactiles confortables, zones sûres.
- Animations : écrans qui glissent (`ScreenTransition`, l'écran plus profond
  entre par la droite), lignes qui se déplient (`Collapse`, hauteur animée
  par `grid-template-rows` et `@starting-style`), mois qui glissent dans le
  sens des flèches. Durées dans `lib/motion.ts`, alignées sur `index.css` ;
  aucune animation si le téléphone demande de les réduire.
- TypeScript strict, ne pas désactiver. Pas de dépendance inutile.
- Accessibilité : tout cliquable est un bouton ou lien avec libellé, focus
  visible, info jamais portée par la seule couleur.

## Règles de développement

- `src/features/<x>/` : le reste du code n'importe que son `index.ts`.
- Un composant par fichier, fichiers < ~300 lignes.
- Factoriser à la deuxième copie. Pas de code mort (`make knip`).
- Commentaires : le pourquoi seulement (le hook
  `.claude/hooks/flag-added-comments.py` signale ceux ajoutés dans `src/`).
- Code en anglais, textes affichés en français.
- Logique métier (calendrier, codes de présence, calculs vélo) en fonctions
  pures, testées en unit ; le plugin et les API mockés dans les tests ; e2e
  seulement quand l'UI change. Pas de vrai compte Google en e2e :
  `openSignedIn(page, { path, workbooks })` (`tests/e2e/support/fakeGoogle.ts`)
  pose une session et répond aux API Google depuis des classeurs en mémoire
  (onglets et grilles par ID, écritures réappliquées ; modifier
  `fake.workbooks` simule un collègue, `appSettings` les réglages déjà dans Drive ; un lot est appliqué en tout ou rien et
  refuse un nom d'onglet déjà pris, comme Google). Aujourd'hui = lundi
  2 novembre 2026 (option `now`).
- Tâche terminée = `make check` vert.

## Version web (iPhone)

Le même build, publié sur GitHub Pages à chaque push sur `main`
(`.github/workflows/pages.yml`, sans `.env.local` : pas d'administration),
installable depuis Safari (`public/manifest.webmanifest`, icônes de
`public/icons/`, régénérées par `make icons`). Pas de service worker : l'app a
besoin du réseau de toute façon, et rien ne risque d'y rester en cache. Hors de
l'app Android (`Capacitor.isNativePlatform()`), les fonctions natives sont
neutres : pas de section Notifications dans les réglages, pas de vérification
en arrière-plan, partage Discord par le menu de partage du système (Web Share
avec l'image) ou, à défaut, image téléchargée et message copié. La connexion
web dure une heure. Les écrans sont calés sur les bords de l'écran (`Screen` :
`fixed inset-0`). Barre d'état normale sur iPhone (pas de
`apple-mobile-web-app-status-bar-style` `black-translucent` ni de
`viewport-fit=cover`) : derrière une barre translucide, Safari retirait sa
hauteur du bas de la page, où rien ne s'affichait. La barre prend la couleur
`theme-color`, que `lib/theme.ts` met au fond du thème. Adresse déclarée dans le client OAuth Web (origine et URI
de redirection, la page elle-même : le plugin renvoie sur
`origin + pathname`).

## Android

`make apk` construit l'APK de release dans Docker (`Dockerfile.android`, dont
les versions SDK/Java suivent `android/`), signé avec la clé de release, gardée
hors du dépôt : `~/.android-keys/mlogistic-release.jks` et son mot de passe
(`.password` à côté), passés au build comme secrets BuildKit, jamais dans une
couche d'image (variables `KEYSTORE`, `KEYSTORE_PASSWORD_FILE` du Makefile).
En CI : secrets GitHub `MLOGISTIC_KEYSTORE_BASE64` et
`MLOGISTIC_KEYSTORE_PASSWORD`. Ne jamais versionner de clé : le client OAuth
Android est lié à son SHA-1, une clé publique permettrait à n'importe qui de
signer une fausse mLogistic qui obtiendrait les accès Google. Procédure dans
le README (« Clé de signature »). Ne pas toucher
`android/app/src/main/assets/public`.
Version : `versionCode` = minutes depuis le 1er janvier 2026, au moment de la
construction (plus grand à chaque APK : il remplace toujours celui installé ;
un `versionCode` égal peut être laissé en place, un plus petit est refusé), `versionName` = tag
(`git describe`), passés à Gradle en `-PversionCode` / `-PversionName` (il
faut donc au moins un commit).
Release : pousser un tag `v*` déclenche `.github/workflows/release-apk.yml`,
qui lance le même `make apk` et publie l'APK en release GitHub.
Icône : un M aux couleurs des codes de présence sur une grille de tableur.
Sources `design/app-icon.svg` (icône complète, aussi favicon et écran de
connexion) et `design/app-icon-foreground.svg` (calque adaptatif, dans la zone
sûre de 66 dp), fond adaptatif dans `values/ic_launcher_background.xml`.
`make icons` (`scripts/icons.sh`, ImageMagick) régénère les PNG
`mipmap-*` et `public/favicon.svg`.

## Commandes

`make help` liste tout. Principales : `make start`, `make test`,
`make test-e2e`, `make check`, `make apk`, `make apk-install`,
`make screenshots` (captures du README, à refaire quand l'interface change).

## Conventions

- Pas de trailer `Co-Authored-By` dans les commits.
- Jamais de tiret long (em-dash, en-dash) : `-`, deux-points ou parenthèses.
- Ménager la machine : tests ciblés en itérant, `make check` en fin de tâche,
  jamais deux vérifications lourdes (dont `make apk`) en même temps.
