# PlayBalance — MVP (tickets T1 à T9)

Application web pour suivre son temps de jeu vidéo : sessions, objectifs et tableau de bord.
Construite avec **Next.js 16** (les pages) et **Supabase** (base de données, comptes, sécurité).
Le plan des données est dans [`data-model.md`](./data-model.md).

## Ce que contient ce dossier

| Dossier / fichier | À quoi il sert |
|---|---|
| `supabase/migrations/0001_tableaux_et_securite.sql` | Crée les 11 tableaux, la sécurité par ligne et le profil automatique (T1) |
| `supabase/seed.sql` | Remplit le catalogue : 6 plateformes, 20 jeux |
| `src/app/` | Une sous-dossier = une page (`connexion`, `sessions`, `objectifs`, `profil`, `tableau-de-bord`) |
| `src/app/*/actions.ts` | Ce qui se passe quand on envoie un formulaire (ajouter, modifier, supprimer) |
| `src/components/` | Morceaux d'interface réutilisés (menu, formulaires) |
| `src/lib/` | Outils : connexion à Supabase, calcul des heures, calculs du tableau de bord |
| `src/proxy.ts` | Renvoie vers la page de connexion toute personne non connectée |
| `.env.example` | Modèle pour tes clés Supabase |

## Installation (une seule fois)

1. **Installe Node.js** (version 20 ou plus) depuis nodejs.org.
2. Ouvre un terminal dans ce dossier, puis tape : `npm install`
3. **Crée un projet** sur supabase.com (gratuit).
4. Dans Supabase, ouvre **SQL Editor** → **New query**, colle tout le contenu de
   `supabase/migrations/0001_tableaux_et_securite.sql`, clique **Run**.
   Fais pareil avec `supabase/seed.sql`.
5. Dans Supabase, ouvre **Project Settings → API Keys** et copie la *Publishable key*,
   puis **Data API** pour copier l'*URL*.
6. Copie le fichier `.env.example` en `.env.local` et colle-y ces deux valeurs.
7. *(Conseillé pour tester)* Dans **Authentication → Sign In / Providers → Email**, désactive
   **Confirm email** : tu pourras créer des comptes de test sans recevoir d'e-mail.
   Si tu la laisses activée, ajoute `http://localhost:3000/auth/confirmation` dans
   **Authentication → URL Configuration → Redirect URLs**.
8. Lance l'application : `npm run dev`, puis ouvre http://localhost:3000

## Vérifier chaque ticket dans le navigateur

- **T1 — Tableaux** : dans Supabase → **Table Editor**, tu vois 11 tableaux, sans l'étiquette « RLS disabled » ; `jeux` contient 20 lignes.
- **T2 — Comptes** : crée un compte sur `/connexion` → déconnecte-toi → reconnecte-toi → ton pseudo s'affiche en haut. Dans Supabase, une ligne est apparue dans `profils`.
- **T3 — Profil et consentement** : après l'inscription, un écran de consentement s'affiche. Sur `/profil`, change ton pseudo et ton fuseau horaire.
- **T4 — Sessions** : sur `/sessions`, ajoute « Fortnite, hier 21 h, 1 h 10 », modifie-la en 1 h 30, puis supprime-la. Ajoute deux sessions à la même heure : un avertissement orange apparaît.
- **T5 — Isolement** : crée un second compte (fenêtre de navigation privée) : sa liste de sessions est vide.
- **T6 — Liens** : dans le formulaire, choisis « Nintendo Switch » : seuls les jeux Switch sont proposés. La liste affiche jeu + plateforme.
- **T7 — Objectifs** : sur `/objectifs`, crée « 5 h max par semaine », mets-le en pause, réactive-le, supprime-le.
- **T8 — Recherche** : sur `/sessions`, tape « fort » et choisis « Ce mois-ci ».
- **T9 — Tableau de bord** : `/tableau-de-bord` affiche le temps de la semaine comparé à ton objectif, tes 3 jeux les plus joués, ton moment préféré et ton jour à risque.

## Ce qui n'est pas encore fait

- **T10** Détection automatique Steam — demandera une clé d'API Steam.
- **T11** Conseils générés par l'IA — demandera une clé d'un fournisseur d'IA ; les tableaux sont prêts.
- **T12** Rappels — le tableau est prêt, pas encore les pages.
- **T13** Autres plateformes — après vérification de leurs API.

## Commandes utiles

- `npm run dev` : lance le site en local, se recharge à chaque modification.
- `npm run build` : vérifie que tout se compile, comme avant une mise en ligne.
- `npm run lint` : repère les erreurs courantes dans le code.
