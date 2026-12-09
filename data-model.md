# PlayBalance — Modèle de données (MVP)

> Ce document décrit **quelles informations** l'application garde, **où** et **qui y a accès**.
> Aucun code ici : c'est le plan que l'on valide avant de construire.

## Décisions de cadrage (validées le 9 décembre 2026)

| Question | Décision |
|---|---|
| Arrivée des sessions de jeu | Détection **automatique sur toutes les plateformes** (la saisie manuelle reste possible en secours, comme le prévoit la présentation) |
| Origine des conseils | **Générés par une IA** à partir des habitudes du joueur |
| Catalogue de jeux | **Commun et fermé** : seul le porteur du projet ajoute des jeux |
| Rôle administrateur | **Aucun dans l'application** : le catalogue est géré directement dans Supabase |

## Petit lexique

- **Tableau** : une liste d'éléments du même genre, comme une feuille de tableur (ex. toutes les sessions de jeu).
- **Ligne** : un élément du tableau (ex. « 1 h de Fortnite le 8 décembre à 21 h »).
- **Colonne** : une seule information sur chaque ligne (ex. l'heure de début).
- **Identifiant (id)** : un code unique créé automatiquement pour chaque ligne, comme un numéro de sécurité sociale ; dans Supabase son type s'appelle `uuid`.
- **Lien** (clé étrangère) : une colonne qui contient l'identifiant d'une ligne d'un autre tableau, pour dire « cette session appartient à ce joueur ».
- **Un-à-plusieurs** : un élément A est relié à plusieurs B, mais chaque B n'a qu'un seul A (un joueur a plusieurs sessions, une session a un seul joueur).
- **Plusieurs-à-plusieurs** : chaque A peut être relié à plusieurs B et inversement (un jeu existe sur plusieurs plateformes, une plateforme a plusieurs jeux).
- **Tableau intermédiaire** : un petit tableau qui sert uniquement à enregistrer les paires d'un lien plusieurs-à-plusieurs.
- **Sécurité par ligne (RLS)** : des règles posées dans la base qui décident, ligne par ligne, qui peut lire ou modifier ; même un pirate qui appelle la base directement est bloqué.
- **Déclencheur** (trigger) : une action que la base exécute toute seule quand quelque chose arrive (ex. « à chaque inscription, créer un profil »).
- **Serveur** : la partie de l'application qui tourne chez nous, jamais dans le navigateur du joueur ; elle seule peut utiliser la **clé de service**, un passe-partout qui ignore les règles RLS.
- **CRUD** : les quatre actions de base sur des données — créer, lire, modifier, supprimer.

Types utilisés : **texte**, **nombre**, **oui/non**, **date** (jour seul), **date et heure**, **identifiant**.
Chaque tableau a aussi une colonne `id` (identifiant) et `cree_le` (date et heure) : je ne les répète pas plus bas.

---

## 1. Tableaux

### Données personnelles (chaque joueur ne voit que les siennes)

**profils** — la fiche du joueur, créée automatiquement à l'inscription.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| id | identifiant | Le **même** identifiant que le compte Supabase (`auth.users`), c'est ce qui fait le lien 1 compte = 1 profil |
| pseudo | texte | « Lea_42 » |
| fuseau_horaire | texte | « Europe/Paris » — indispensable pour savoir si une session est « le soir » ou « la nuit » |
| consentement_suivi | oui/non | Le joueur a-t-il accepté qu'on collecte son temps de jeu (RGPD) ? |
| consentement_le | date et heure | Quand il a accepté — preuve en cas de contrôle |

**comptes_plateformes** — les comptes de jeu que le joueur a reliés (Steam, Xbox…).

| Colonne | Type | Exemple / rôle |
|---|---|---|
| profil_id | lien → profils | À qui appartient ce compte |
| plateforme_id | lien → plateformes | « Steam » |
| identifiant_externe | texte | Le numéro du joueur chez la plateforme, ex. SteamID « 76561198… » |
| actif | oui/non | Non = le joueur a mis la synchronisation en pause |
| derniere_synchro_le | date et heure | Dernière récupération réussie — pour afficher « à jour il y a 10 min » |

**jetons_plateformes** — les « clés d'accès » qui permettent au serveur d'interroger la plateforme au nom du joueur.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| compte_plateforme_id | lien → comptes_plateformes | Un jeton par compte relié |
| jeton_acces | texte (chiffré) | Ne doit **jamais** arriver dans le navigateur |
| expire_le | date et heure | Pour savoir quand le renouveler |

**releves_temps** — des « photos » régulières du compteur de temps de jeu fourni par la plateforme.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| compte_plateforme_id | lien → comptes_plateformes | Quel compte a été interrogé |
| jeu_id | lien → jeux (vide si jeu inconnu) | Fortnite |
| nom_jeu_brut | texte | Le nom tel que la plateforme l'envoie, gardé si le jeu n'est pas dans le catalogue |
| temps_total_minutes | nombre | 1 245 (compteur cumulé depuis toujours) |
| releve_le | date et heure | Moment de la photo |

> Pourquoi ce tableau ? Certaines plateformes ne donnent pas « session de 21 h à 22 h » mais seulement un compteur total. En comparant deux photos (1 245 min à 21 h, 1 305 min à 22 h), le serveur en déduit une session de 60 min.

**sessions_jeu** — chaque période de jeu, détectée ou saisie. C'est le cœur de l'application.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| profil_id | lien → profils | À qui appartient la session |
| jeu_id | lien → jeux (vide si jeu inconnu) | Fortnite |
| nom_jeu_brut | texte | Rempli seulement si le jeu détecté n'est pas au catalogue |
| plateforme_id | lien → plateformes | PlayStation 5 |
| compte_plateforme_id | lien → comptes_plateformes (vide si saisie manuelle) | D'où vient la détection |
| debut | date et heure | 8 déc. 2026, 21 h 00 |
| fin | date et heure | 8 déc. 2026, 22 h 10 |
| source | texte (« auto » ou « manuel ») | Pour savoir si le joueur peut la modifier |
| identifiant_externe | texte (vide si manuel) | Empêche d'importer deux fois la même session |

**objectifs** — les limites que le joueur se fixe ou que l'IA lui propose.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| profil_id | lien → profils | À qui appartient l'objectif |
| conseil_id | lien → conseils (vide si créé à la main) | Le conseil qui l'a proposé |
| type | texte | « max_par_semaine », « pas_apres_heure », « pause_toutes_les » |
| valeur_minutes | nombre | 300 (= 5 h par semaine), ou 1 380 (= 23 h) pour « pas après 23 h » |
| date_debut | date | 7 déc. 2026 |
| date_fin | date (vide = sans fin) | 3 janv. 2027 |
| actif | oui/non | Le joueur peut le mettre en pause |

**conseils** — chaque conseil écrit par l'IA pour un joueur, et la réaction du joueur.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| profil_id | lien → profils | Destinataire |
| texte | texte | « Tu joues surtout le dimanche soir après 23 h : essaie d'arrêter à 22 h 30 ce dimanche. » |
| categorie | texte | « pause », « objectif », « horaire » |
| version_consignes | texte | « v3 » — la version des instructions données à l'IA, validées par les experts santé |
| statut | texte | « nouveau », « suivi », « ignoré » |
| note | nombre (1 à 5, vide tant que non noté) | 4 — sert au KPI « 70 % de conseils notés 4/5 ou plus » |
| note_le | date et heure | Quand il a noté |

**rappels** — les notifications programmées par le joueur.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| profil_id | lien → profils | À qui appartient le rappel |
| conseil_id | lien → conseils (vide si créé à la main) | Le conseil à l'origine du rappel |
| message | texte | « Pause ! Bois un verre d'eau. » |
| heure | texte (HH:MM) | « 22:30 » |
| jours | texte | « lun,mer,dim » |
| actif | oui/non | Allumé / éteint |

### Catalogue commun (lecture pour tous, géré par toi dans Supabase)

**plateformes** — ex. Steam (PC), PlayStation, Xbox, Nintendo Switch, Android, iOS.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| nom | texte | « Steam » |
| detection_auto_disponible | oui/non | Oui pour Steam ; non tant qu'aucune connexion n'existe — l'appli propose alors la saisie manuelle |

**jeux** — le catalogue fermé.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| nom | texte | « Fortnite » |
| genre | texte | « Battle royale » |
| image_url | texte | Lien vers la jaquette |

**jeux_plateformes** — tableau intermédiaire : sur quelles plateformes existe chaque jeu, et sous quel numéro.

| Colonne | Type | Exemple / rôle |
|---|---|---|
| jeu_id | lien → jeux | Fortnite |
| plateforme_id | lien → plateformes | Steam |
| identifiant_externe | texte | Le numéro du jeu chez la plateforme (ex. « appid » Steam) — c'est ce qui permet de reconnaître le jeu à la détection |

### Ce qui n'est **pas** un tableau

Les chiffres du tableau de bord (temps de la semaine, jeux les plus joués, heures favorites, jours à risque) sont **calculés à la volée** à partir de `sessions_jeu`. On ne les stocke pas : ils seraient faux dès la session suivante.

---

## 2. Liens entre les tableaux

```
auth.users (compte Supabase)
   │ 1-à-1
profils ─┬─< comptes_plateformes ─┬─ 1-à-1 ─ jetons_plateformes
         │                         └─< releves_temps
         ├─< sessions_jeu
         ├─< objectifs
         ├─< conseils ─┬─< objectifs   (un conseil peut proposer des objectifs)
         │             └─< rappels     (un conseil peut créer des rappels)
         └─< rappels

jeux >──< plateformes        via jeux_plateformes (plusieurs-à-plusieurs)
jeux ──< sessions_jeu,  jeux ──< releves_temps
plateformes ──< sessions_jeu,  plateformes ──< comptes_plateformes

Légende : ─< = un-à-plusieurs (« un … a plusieurs … »)   >──< = plusieurs-à-plusieurs
```

En phrases :

- **Un compte ↔ un profil** (un-à-un) : le profil réutilise l'identifiant du compte.
- **Un profil → plusieurs** comptes reliés, sessions, objectifs, conseils, rappels (un-à-plusieurs).
- **Un compte relié → un jeton** (un-à-un, séparé pour la sécurité) et **plusieurs relevés**.
- **Un jeu → plusieurs sessions** ; **une plateforme → plusieurs sessions**.
- **Jeux ↔ plateformes** : plusieurs-à-plusieurs, via `jeux_plateformes`. Ex. Fortnite existe sur Steam, PlayStation et Switch ; la Switch propose des centaines de jeux.
- **Un conseil → plusieurs objectifs ou rappels** possibles (facultatif).

---

## 3. Critique de ma propre proposition

Ce que j'ai vérifié, et ce que j'ai déjà corrigé dans les tableaux ci-dessus :

**Doublons possibles**
- *Durée stockée en plus du début et de la fin* : `duree_minutes` se calcule (fin − début). La garder en plus, c'est risquer « début 21 h, fin 22 h, durée 90 min ». → **Retirée.** En saisie manuelle, le joueur tape « début + durée » et l'appli calcule la fin.
- *La même session importée deux fois* (synchro relancée, ou session auto + saisie manuelle du même moment). → **Ajout** de `identifiant_externe` dans `sessions_jeu` avec la règle « unique par compte relié » ; pour les chevauchements auto/manuel, l'appli affichera un avertissement (à prévoir au ticket T4).
- *Objectif hebdo dans `profils` ET dans `objectifs`* : deux endroits pour la même info. → **Gardé uniquement dans `objectifs`.**
- *E-mail copié dans `profils`* : il est déjà dans le compte Supabase. → **Non copié.**

**Informations manquantes**
- *Fuseau horaire* : sans lui, « jouer à 23 h » serait calculé à l'heure de Londres ou de New York. → **Ajouté.**
- *Consentement RGPD et sa date* : obligatoire pour suivre des habitudes de jeu (cf. diapo « Limites »). → **Ajouté.**
- *Jeu détecté absent du catalogue fermé* : sans solution, la session serait perdue. → **Ajout** de `nom_jeu_brut` et `jeu_id` facultatif ; tu verras ces jeux inconnus dans Supabase et pourras les ajouter au catalogue.
- *Traçabilité des conseils IA* : les experts santé ne peuvent pas relire chaque conseil généré. → **Ajout** de `version_consignes` : les experts valident les *instructions* données à l'IA, et on sait quelle version a produit quel conseil.

**Tableaux intermédiaires oubliés**
- *Jeux ↔ plateformes* : sans lui, impossible de traduire « appid Steam 1172470 » en « Apex Legends ». → **Ajouté** (`jeux_plateformes`).
- *Relevés de compteur* : la détection automatique ne fournit pas toujours des sessions toutes faites. → **Ajouté** (`releves_temps`).

**Informations stockées pour rien (ou dangereuses à stocker)**
- *Statistiques du tableau de bord* : calculées à la volée (voir plus haut).
- *Texte complet envoyé à l'IA* (avec tout l'historique du joueur) : données personnelles en double, sans utilité après coup. → **Non stocké** ; seule la version des consignes est gardée.
- *Jetons d'accès dans `comptes_plateformes`* : ce tableau est lisible par le joueur, donc par son navigateur. → **Déplacés** dans `jetons_plateformes`, inaccessible depuis le navigateur.

**Point de vigilance hors base de données**
La détection automatique *sur toutes les plateformes* est le plus gros risque du MVP. À ma connaissance, Steam fournit surtout des **compteurs de temps cumulés** (d'où `releves_temps`), et les consoles (PlayStation, Xbox, Nintendo) ainsi que les téléphones n'offrent pas d'accès public simple au temps de jeu d'un utilisateur. C'est à confirmer pendant la phase de planification (« Premiers contacts pour l'accès aux API »). Le modèle est prêt pour toutes les plateformes, mais les tickets commencent par Steam + saisie manuelle pour que tu aies une application utilisable rapidement.

---

## 4. Règles d'accès

« Le joueur » = l'utilisateur connecté. « Toi » = toi dans l'interface Supabase. « Le serveur » = le code côté serveur avec la clé de service. La sécurité par ligne (RLS) est **activée sur tous les tableaux**.

- **profils** : chaque joueur voit et modifie uniquement son propre profil ; il est ajouté automatiquement par un déclencheur à l'inscription et supprimé avec le compte.
- **comptes_plateformes** : chaque joueur voit, relie, met en pause et supprime uniquement ses propres comptes ; les dates de synchro sont mises à jour par le serveur.
- **jetons_plateformes** : aucun joueur ne peut voir, ajouter, modifier ou supprimer un jeton ; seul le serveur y a accès (aucune règle de lecture pour le navigateur).
- **releves_temps** : seul le serveur ajoute et lit les relevés ; le joueur n'y a pas accès directement, et ils sont supprimés avec son compte.
- **sessions_jeu** : chaque joueur voit uniquement ses sessions, ajoute des sessions manuelles, modifie seulement ses sessions manuelles, et peut supprimer n'importe laquelle des siennes ; les sessions automatiques sont ajoutées par le serveur.
- **objectifs** : chaque joueur voit, ajoute, modifie et supprime uniquement ses propres objectifs ; le serveur peut en ajouter quand l'IA en propose.
- **conseils** : chaque joueur voit uniquement ses conseils et ne peut modifier que leur statut et leur note ; seul le serveur (l'IA) en ajoute, et ils ne sont supprimés qu'avec le compte (pour garder les notes du KPI).
- **rappels** : chaque joueur voit, ajoute, modifie et supprime uniquement ses propres rappels.
- **plateformes**, **jeux**, **jeux_plateformes** : tout joueur connecté peut les lire ; personne ne peut ajouter, modifier ou supprimer depuis l'application — seulement toi, dans Supabase.

---

## 5. Tickets

L'ordre suit : données → comptes → CRUD d'une première entité → lien entre entités → recherche → tableau de bord, puis les fonctions qui dépendent de services extérieurs (détection automatique, IA).

- **T1 — Créer les tableaux et la sécurité** — terminé quand je peux voir dans Supabase (Table Editor) les 11 tableaux avec la mention « RLS enabled » sur chacun, et le catalogue rempli (6 plateformes, une vingtaine de jeux avec leurs plateformes).
- **T2 — Inscription, connexion et profil automatique** — terminé quand je peux, dans le navigateur, créer un compte, me déconnecter, me reconnecter, et voir mon pseudo en haut de la page ; et qu'une nouvelle ligne apparaît dans `profils` sans que j'aie rien fait.
- **T3 — Page Profil et consentement** — terminé quand je peux voir et modifier mon pseudo et mon fuseau horaire, et que l'appli me bloque sur un écran de consentement tant que je n'ai pas accepté le suivi.
- **T4 — CRUD des sessions manuelles (première entité)** — terminé quand je peux ajouter « Fortnite, hier 21 h, 1 h 10 », la voir dans ma liste, la modifier en « 1 h 30 », puis la supprimer, et qu'un avertissement s'affiche si j'ajoute une session qui en chevauche une autre.
- **T5 — Vérifier l'isolement entre joueurs** — terminé quand je peux voir, connecté avec un second compte de test, une liste de sessions vide alors que le premier compte en a trois.
- **T6 — Lier sessions, jeux et plateformes** — terminé quand je peux voir, en choisissant « Nintendo Switch » dans le formulaire, uniquement les jeux disponibles sur Switch, et ma liste de sessions affiche la jaquette, le nom du jeu et la plateforme.
- **T7 — Objectifs** — terminé quand je peux voir dans la page Objectifs l'objectif « 5 h max par semaine » que je viens de créer, le mettre en pause et le supprimer.
- **T8 — Recherche dans l'historique** — terminé quand je peux voir, en tapant « fort » et en choisissant « ce mois-ci », uniquement mes sessions Fortnite de décembre.
- **T9 — Tableau de bord** — terminé quand je peux voir mon temps de jeu de la semaine comparé à mon objectif, mes 3 jeux les plus joués, ma tranche horaire favorite et mon « jour à risque », avec des chiffres qui correspondent aux sessions que j'ai saisies.
- **T10 — Détection automatique Steam** — terminé quand je peux voir, après avoir relié mon compte Steam et joué 30 minutes, une nouvelle session marquée « auto · Steam » dans ma liste, sans l'avoir saisie (et je ne peux pas la modifier, seulement la supprimer).
- **T11 — Conseils générés par l'IA** — terminé quand je peux voir, en cliquant « Nouveau conseil », un conseil qui cite mes vraies habitudes (ex. « tu joues surtout le dimanche soir »), le marquer « suivi » et lui mettre 4/5.
- **T12 — Rappels** — terminé quand je peux voir la liste de mes rappels, en créer un pour 22 h 30 le dimanche (à la main ou depuis un conseil) et le désactiver.
- **T13 — Autres plateformes (une par ticket, après vérification)** — terminé quand je peux voir, dans la page « Comptes reliés », chaque plateforme marquée « connectable » ou « saisie manuelle seulement », selon ce que les vérifications de la phase de planification auront confirmé.
