<p align="center">
  <img src="design/app-icon.svg" alt="" width="96" height="96">
</p>

<h1 align="center">mLogistic</h1>

<p align="center">
  La logistique Marmelab depuis le téléphone : présence au bureau, trajets vélo, récaps Discord.<br>
  Application Android (APK) et version web installable (iPhone compris), connexion avec le compte Google Marmelab.
</p>

<p align="center">
  <img src="docs/images/home.png" alt="Accueil" width="200">
  <img src="docs/images/presence.png" alt="Présence du mois" width="200">
  <img src="docs/images/bike.png" alt="Trajets vélo" width="200">
  <img src="docs/images/settings.png" alt="Réglages" width="200">
</p>

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Installer sur un téléphone](#installer-sur-un-téléphone)
- [Administration](#administration)
- [Développer](#développer)
- [Configuration Google](#configuration-google)
- [Documentation](#documentation)

## Fonctionnalités

**Présence** (Sheet « Planning Pointage Bureau »)

- Saisie du jour depuis l'accueil, journée entière ou demi-journées.
- Vue du mois : code rapide en un tap, remplissage des jours vides, effacement du mois.
- Semaine type (dans les réglages) : appliquée d'un tap aux jours encore vides, sur l'accueil pour la semaine, dans la vue du mois à partir d'aujourd'hui.
- Détection du bureau par son IP publique : proposition de saisie à l'arrivée, notification en arrière-plan.

**Vélo** (Sheet « Estimation indemnité vélo »)

- Jours à vélo pré-cochés depuis la présence, totaux en km et en euros.
- Clôture du mois : onglet `Historique MM-AAAA`, passage au mois suivant.
- Récap envoyé sur Discord : image du mois, message et résumé.

**Rappels** : clôture vélo, arrivée au bureau. Chacun se règle ou se coupe dans les réglages.

**Affichage** : thème clair, sombre ou comme le téléphone.

## Installer sur un téléphone

### Android (version complète)

1. Sur le téléphone, ouvrir
   <https://github.com/JulienMattiussi/mlogistic/releases/latest> et
   télécharger le fichier `mlogistic-v….apk`.
2. L'ouvrir : Android demande d'autoriser l'installation depuis le navigateur
   (ou le gestionnaire de fichiers) la première fois. Accepter, puis
   **Installer**. Les versions suivantes s'installent par-dessus, réglages
   conservés.
3. **Première ouverture** : comme pour la version web, se connecter puis coller
   les liens de ses Sheets dans les réglages.
4. Dans **Réglages > Notifications**, l'encadré « Ce téléphone » signale ce qui
   empêcherait les notifications d'arriver (batterie, autorisations), avec le
   bouton pour corriger. Certains fabricants (Xiaomi, Samsung, Oppo...) ont en
   plus leur propre économiseur de batterie : y mettre l'app sans restriction.

### iPhone, ou tout navigateur (version web)

Adresse : <https://julienmattiussi.github.io/mlogistic/>

**Installer** (une icône sur l'écran d'accueil, l'app s'ouvre en plein écran) :

- **iPhone** : ouvrir l'adresse dans **Safari** (pas un autre navigateur),
  puis **Partager > Sur l'écran d'accueil** ;
- **Android** : ouvrir l'adresse dans **Chrome**, puis menu **⋮ > Ajouter à
  l'écran d'accueil** (ou « Installer l'application »).

**Première ouverture** : se connecter avec son compte Google Marmelab, puis
dans les réglages coller les liens de ses Sheets (planning de présence de
l'année, Sheet vélo) ; le titre de chaque classeur s'affiche dessous pour
vérifier. Les réglages sont sauvegardés dans le Google Drive de chacun
(dossier caché de l'app) : ils suivent d'un appareil à l'autre et survivent à
une réinstallation.

**Différences avec l'app Android** :

- pas de vérification du bureau app fermée : la proposition « Je suis au
  bureau » apparaît seulement à l'ouverture ;
- pas de rappels ni de notifications ;
- reconnexion Google au bout d'une heure ;
- partage Discord par le menu de partage du système (un tap de plus pour
  choisir Discord) ;

## Administration

Pour qui tient le planning de présence de l'équipe. La carte **Administration**
de l'accueil :

- crée l'onglet du mois suivant, puis vérifie et répare le nouvel onglet
  (lignes vides, dates, jours ouvrés, couleurs, légende) et propose de retirer
  les personnes parties ;
- en décembre, crée le classeur de l'année suivante : partages recopiés, jours
  fériés de l'année, Janvier construit depuis Décembre, transfert de propriété
  au propriétaire de l'ancien classeur, annonce sur Discord ;
- rappelle par une notification, au moment réglé, que l'onglet du mois suivant
  manque.

Elle n'apparaît que pour les e-mails de `VITE_ADMIN_EMAILS` (`.env.local`, non
versionné), donc seulement dans l'APK [construit en local](#construire-et-publier-lapk) :
ni l'APK publié ni la version web ne l'ont.

## Développer

```bash
nvm use && make install
make start        # http://localhost:4250
make start-lan    # accessible depuis un téléphone du même réseau
```

| Commande           | Rôle                                                   |
| ------------------ | ------------------------------------------------------ |
| `make check`       | build, types, lint, code mort, format, tests unitaires |
| `make test-e2e`    | parcours dans un navigateur, écran de téléphone        |
| `make screenshots` | régénère les captures de ce README                     |
| `make icons`       | régénère les icônes depuis `design/*.svg`              |
| `make help`        | liste toutes les commandes                             |

Les tests e2e n'utilisent aucun vrai compte : un faux Google répond depuis des classeurs en mémoire.

### Construire et publier l'APK

Seul Docker est nécessaire : ni Java ni SDK Android sur la machine. Il faut
aussi la [clé de signature](#clé-de-signature).

```bash
make apk          # construit build/mlogistic.apk, signé (avec l'administration de .env.local)
make apk-install  # l'installe sur un téléphone relié à adb (USB ou débogage sans fil)
```

Publier une version pour tout le monde : pousser un tag, le workflow
`.github/workflows/release-apk.yml` construit l'APK et le joint à une release
GitHub.

```bash
git tag v1.0 && git push origin v1.0
```

### Clé de signature

L'APK est signé avec une clé gardée hors du dépôt. Android n'installe une mise
à jour que signée par la même clé, et Google n'accepte la connexion que depuis
l'app signée par la clé déclarée (client OAuth Android, plus bas).

| Fichier                                      | Contenu                              |
| -------------------------------------------- | ------------------------------------ |
| `~/.android-keys/mlogistic-release.jks`      | la clé (alias `mlogistic`)           |
| `~/.android-keys/mlogistic-release.password` | son mot de passe, seul sur une ligne |

Les deux sont à sauvegarder dans un gestionnaire de mots de passe : clé
perdue, l'app ne se met plus à jour (désinstaller, nouvelle clé, nouveau
client OAuth Android).

Créer la clé (une fois) :

```bash
docker run --rm -it -v ~/.android-keys:/keys eclipse-temurin:21-jdk-noble \
  keytool -genkeypair -v -keystore /keys/mlogistic-release.jks -alias mlogistic \
  -keyalg RSA -keysize 4096 -validity 10000
```

Lire son empreinte SHA-1 (pour Google Cloud) :

```bash
docker run --rm -it -v ~/.android-keys:/keys eclipse-temurin:21-jdk-noble \
  keytool -list -v -keystore /keys/mlogistic-release.jks -alias mlogistic
```

Pour les releases GitHub, deux secrets du dépôt (**Settings > Secrets and
variables > Actions**) :

- `MLOGISTIC_KEYSTORE_BASE64` : `base64 -w0 ~/.android-keys/mlogistic-release.jks` ;
- `MLOGISTIC_KEYSTORE_PASSWORD` : le mot de passe.

## Configuration Google

À faire une fois, avec un compte **marmelab.com**, dans un seul projet Google Cloud : **mLogistic** (ID `mlogistic`, numéro `818098825011`).

### 1. Projet et API

1. <https://console.cloud.google.com>, organisation `marmelab.com` : **Nouveau projet** `mLogistic`.
2. **API et services > Bibliothèque**, activer :
   - **Google Sheets API** : lire et écrire les classeurs ;
   - **Google Drive API** : réglages de chacun (dossier caché de l'app) ; pour l'administration, copier le classeur de l'année et ses partages ;
   - **Apps Script API** : appeler le script qui retire les images.

### 2. Écran de consentement

**API et services > Écran de consentement OAuth**, puis **Commencer** :

- nom `mLogistic`, e-mail d'assistance : le sien ;
- **Audience : Interne** (comptes marmelab.com seulement, pas de validation Google) ;
- coordonnées : les siennes, accepter le règlement, **Créer**.

### 3. Clients OAuth

**Google Auth Platform > Clients > Créer un client**, deux fois :

|                                | Client Web                                                                             | Client Android                                                |
| ------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Type                           | Application Web                                                                        | Android                                                       |
| Nom                            | `mLogistic web`                                                                        | `mLogistic Android release`                                   |
| Origines JavaScript autorisées | `http://localhost:4250`, `https://julienmattiussi.github.io`                           |                                                               |
| URI de redirection autorisés   | `http://localhost:4250/`, `https://julienmattiussi.github.io/mlogistic/` (avec le `/`) |                                                               |
| Nom du package                 |                                                                                        | `dev.yavadeus.mlogistic`                                      |
| Empreinte SHA-1                |                                                                                        | `30:BF:39:02:EB:1A:3D:BE:DF:72:23:76:35:92:21:3B:31:69:31:17` |

- L'**ID du client Web** va dans `.env` (`VITE_GOOGLE_WEB_CLIENT_ID`). Il sert aussi sur Android. Son code secret ne sert pas.
- Les origines et URI de redirection ne servent qu'au navigateur : `make start` et la version web. Si le dépôt change de propriétaire (organisation Marmelab), l'adresse de la version web change aussi : la déclarer ici.

### 4. Script Apps Script

L'API Sheets ne voit pas les images posées sur les cellules. Le script [apps-script/Code.gs](apps-script/Code.gs) les retire des onglets créés par l'app.

1. <https://script.google.com> : **Nouveau projet** `mLogistic`, coller [Code.gs](apps-script/Code.gs).
2. **Paramètres du projet** : cocher « Afficher le fichier manifeste "appsscript.json" dans l'éditeur », puis y coller [appsscript.json](apps-script/appsscript.json).
3. **Paramètres du projet > Projet Google Cloud Platform > Changer de projet** : numéro `818098825011`.
4. <https://script.google.com/home/usersettings> : activer « API Google Apps Script ».
5. **Déployer > Nouveau déploiement**, type **Exécutable d'API**, accès « Toute personne de marmelab.com ».
6. Copier l'**ID de déploiement** (`AKfycb…`, pas l'ID de script) dans `.env` (`VITE_APPS_SCRIPT_DEPLOYMENT_ID`).

Mise à jour du script : le recopier, puis **Déployer > Gérer les déploiements > Modifier > Nouvelle version**. L'ID de déploiement ne change pas.

### 5. Variables d'environnement

| Variable                         | Fichier                        | Rôle                                                         |
| -------------------------------- | ------------------------------ | ------------------------------------------------------------ |
| `VITE_GOOGLE_WEB_CLIENT_ID`      | `.env` (versionné, pas secret) | Client OAuth Web                                             |
| `VITE_APPS_SCRIPT_DEPLOYMENT_ID` | `.env` (versionné)             | Script qui retire les images (vide : elles restent)          |
| `VITE_ADMIN_EMAILS`              | `.env.local` (non versionné)   | Qui voit l'administration (e-mails séparés par des virgules) |

Après un changement : relancer `make start`, ou reconstruire l'APK.

### 6. Publication de la version web (GitHub Pages)

1. Dépôt GitHub, **Settings > Pages > Source : GitHub Actions** (ne pas
   choisir de workflow proposé).
2. Le client OAuth Web (étape 3) déclare l'origine `https://<propriétaire>.github.io`
   et l'URI de redirection `https://<propriétaire>.github.io/mlogistic/`.
3. Chaque push sur `main` publie le site (`.github/workflows/pages.yml`, onglet
   Actions, workflow « Web app »), construit sans `.env.local`.

Si le dépôt change de propriétaire (organisation Marmelab), l'adresse devient
`https://<organisation>.github.io/mlogistic/` : la déclarer dans le client
OAuth Web et la mettre à jour ici.

## Documentation

- [AGENTS.md](AGENTS.md) : architecture, conventions, comportement détaillé de chaque fonctionnalité.
- [docs/sheets.md](docs/sheets.md) : structure des deux classeurs et règles métier.

## Licence

[MIT](LICENSE)
