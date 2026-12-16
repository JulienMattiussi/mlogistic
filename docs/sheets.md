# Les classeurs Google

## Présence : « Planning Pointage Bureau AAAA »

Un classeur par an, partagé avec toute l'équipe. L'app en garde un par année dans ses réglages.

- Onglets : un par mois, nommé en français (`Janvier`, `Février`, ..., `Aout`
  sans accent, `Décembre`), le plus récent en tête ; plus `JOURS-FERIES`
  (colonne A : dates `date(AAAA,M,J)`, colonne B : libellé ; une date peut
  être remplacée par un texte, ex. Pentecôte « plus férié »).
- Onglet mensuel :
  - `B1` = `date(AAAA,MM,1)`, puis `C1 = B1+1`... jusqu'à `AF` ; ligne 2 = ligne 1.
  - Ligne 3 : `O` (ouvré) ou `F` (week-end ou date de `JOURS-FERIES`), calculé.
  - À partir de la ligne 4 : une personne par ligne (nom complet en colonne A,
    tri par nom), jusqu'à une ligne vide avant les totaux. La liste change
    d'un mois à l'autre.
  - Codes (casse indifférente) : `P` présentiel, `T` télétravail, `A` absent,
    `D` déplacement client ou conférence, `S` séminaire ; demi-journées en
    `X/Y` (ex. `P/T`, compte 0,5 de chaque).
  - `AG:AO` : totaux P/T/A/D, jours travaillés, primes (formules) ; sous les
    lignes : présents par jour, légende et paramètres (prime max, valeur d'une
    journée de télétravail).
- Mois suivant (même année) : dupliquer le dernier onglet, le renommer, mettre
  `B1` au 1er du mois (une date, pas une formule), vider la saisie (`B4:AF<dernière personne>`), le placer
  en tête. Pas de pré-remplissage.
- Nouvelle année : copier le classeur de l'année précédente, ne garder que
  `JOURS-FERIES` et `Janvier` (vidé, `B1` à la nouvelle année), réécrire les
  jours fériés de l'année (Pâques et Ascension calculées).

## Vélo : « Estimation indemnite velo »

Converti depuis un `.ods` (format conservé tel quel ; vérifier que le fichier
utilisé est bien de type Google Sheets, pas le `.ods` importé).

- `Calculs` :
  - paramètres : km aller `C4`, km retour `C5`, km par jour `G4` (`=C4+C5`),
    tarif `C8` (libellé « Indemnité jour », mais ce sont bien des euros par km) ;
  - planning : mois `Q12` (numéro), année `S12` ; lignes 14 à 44 : jour `P`
    (`P14 = 1`, puis `=P14+1`), date `Q` (`=DATE($S$12,$Q$12,P14)`), libellé
    `R` (`=Q14`, format jour), **`x` en `S`** les jours à vélo ;
  - totaux : jours `S4` (`=COUNTA(S14:S44)`), km `S6` (`=S4*G4`), euros
    `S8` (`=S6*C8`) ;
  - la ligne 44 porte toujours un 31e jour : pour un mois plus court, c'est le
    1er du mois suivant, à ne jamais cocher (`COUNTA` le compterait).
- Certaines copies de ce classeur n'ont plus de formules, seulement des
  valeurs (dates `12/1/26` relues comme le 12 janvier, totaux figés). L'app
  s'en accommode : le jour n est lu ligne 13 + n, sans regarder la colonne `Q`,
  et à chaque écriture elle remplit elle-même dates, libellés et totaux dans
  les cellules sans formule (`computedRequests`). Les formules présentes ne
  sont jamais remplacées.
- `Historique MM-YYYY` : copie **en valeurs** du bloc `Calculs!P4:S44`, collée
  en `A1` (totaux en `C1:D5`, planning en `A9:D41`, `x` en colonne D), la plus
  récente en tête (juste après `Calculs`). Les anciens mois marquent les jours
  avec `1` au lieu de `x`.
- Clôture d'un mois (faite par l'app, « Clôturer ») : copier `P4:S44` en
  valeurs, avec les formats de `Calculs` (dates en jj/mm/aaaa), sans les jours au-delà du mois, dans un nouvel onglet `Historique MM-YYYY` juste après `Calculs`
  (ou mettre à jour celui qui existe), puis passer `Calculs` au mois suivant
  (`Q12`, `S12`) et vider les `x`. Le mois à remplir est celui qui suit le
  dernier Historique.
- Règle : un jour de présence contenant `P` (demi-journée comprise) donne un
  trajet ; `S` dépend du lieu du séminaire, à décider à la main ; le reste ne
  compte pas.
- Le récap Discord est une image de l'onglet `Historique` du mois, avec un
  résumé (jours, km, euros) dans le message.
