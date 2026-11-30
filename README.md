<p align="center">
  <img src="design/app-icon.svg" alt="" width="96" height="96">
</p>

<h1 align="center">mLogistic</h1>

<p align="center">
  La logistique Marmelab depuis le téléphone : présence au bureau, trajets vélo, récaps Discord.<br>
  Application Android (APK), connexion avec le compte Google Marmelab.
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
- [Développer](#développer)
- [Configuration Google](#configuration-google)
- [Documentation](#documentation)

## Fonctionnalités

**Présence** (Sheet « Planning Pointage Bureau »)

- Saisie du jour depuis l'accueil, journée entière ou demi-journées.
- Vue du mois : code rapide en un tap, remplissage des jours vides, effacement du mois.
- Détection du bureau par son IP publique : proposition de saisie à l'arrivée, notification en arrière-plan.

**Vélo** (Sheet « Estimation indemnité vélo »)

- Jours à vélo pré-cochés depuis la présence, totaux en km et en euros.
- Clôture du mois : onglet `Historique MM-AAAA`, passage au mois suivant.
- Récap envoyé sur Discord : image du mois, message et résumé.

**Administration** (réservée aux e-mails de `VITE_ADMIN_EMAILS`)

- Création de l'onglet du mois suivant, vérification et réparation du classeur.
- Création du classeur de l'année suivante, partages recopiés, transfert de propriété.

**Rappels** : clôture vélo, onglet du mois suivant, arrivée au bureau. Chacun se règle ou se coupe dans les réglages.

## Installer sur un téléphone

Seul Docker est nécessaire : ni Java ni SDK Android sur la machine. Il faut
aussi la [clé de signature](#clé-de-signature).

```bash
make apk          # construit build/mlogistic.apk, signé
make apk-install  # l'installe sur un téléphone relié à adb (USB ou débogage sans fil)
```

Chaque tag `v*` poussé publie aussi l'APK dans les Releases GitHub.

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

## Configuration Google

À faire une fois, avec un compte **marmelab.com**, dans un seul projet Google Cloud : **mLogistic** (ID `mlogistic`, numéro `818098825011`).

### 1. Projet et API

1. <https://console.cloud.google.com>, organisation `marmelab.com` : **Nouveau projet** `mLogistic`.
2. **API et services > Bibliothèque**, activer :
   - **Google Sheets API** : lire et écrire les classeurs ;
   - **Google Drive API** : copier le classeur de l'année et ses partages ;
   - **Apps Script API** : appeler le script qui retire les images.

### 2. Écran de consentement

**API et services > Écran de consentement OAuth**, puis **Commencer** :

- nom `mLogistic`, e-mail d'assistance : le sien ;
- **Audience : Interne** (comptes marmelab.com seulement, pas de validation Google) ;
- coordonnées : les siennes, accepter le règlement, **Créer**.

### 3. Clients OAuth

**Google Auth Platform > Clients > Créer un client**, deux fois :

|                              | Client Web                             | Client Android                                                |
| ---------------------------- | -------------------------------------- | ------------------------------------------------------------- |
| Type                         | Application Web                        | Android                                                       |
| Nom                          | `mLogistic web`                        | `mLogistic Android`                                           |
| Origine JavaScript autorisée | `http://localhost:4250`                |                                                               |
| URI de redirection autorisé  | `http://localhost:4250/` (avec le `/`) |                                                               |
| Nom du package               |                                        | `dev.yavadeus.mlogistic`                                      |
| Empreinte SHA-1              |                                        | `30:BF:39:02:EB:1A:3D:BE:DF:72:23:76:35:92:21:3B:31:69:31:17` |

- L'**ID du client Web** va dans `.env` (`VITE_GOOGLE_WEB_CLIENT_ID`). Il sert aussi sur Android. Son code secret ne sert pas.
- L'origine et l'URI de redirection ne servent qu'au navigateur (`make start`).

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

## Documentation

- [AGENTS.md](AGENTS.md) : architecture, conventions, comportement détaillé de chaque fonctionnalité.
- [docs/sheets.md](docs/sheets.md) : structure des deux classeurs et règles métier.

## Licence

[MIT](LICENSE)
