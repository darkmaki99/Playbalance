-- =====================================================================
-- PlayBalance — T1 : création des tableaux et de la sécurité par ligne
-- À coller dans Supabase > SQL Editor, puis cliquer sur « Run ».
-- Référence : data-model.md
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. CATALOGUE COMMUN (lecture pour tous, géré par toi dans Supabase)
-- ---------------------------------------------------------------------

create table public.plateformes (
  id uuid primary key default gen_random_uuid(),
  nom text not null unique,
  detection_auto_disponible boolean not null default false,
  cree_le timestamptz not null default now()
);

create table public.jeux (
  id uuid primary key default gen_random_uuid(),
  nom text not null unique,
  genre text,
  image_url text,
  cree_le timestamptz not null default now()
);

-- Tableau intermédiaire : sur quelles plateformes existe chaque jeu
create table public.jeux_plateformes (
  id uuid primary key default gen_random_uuid(),
  jeu_id uuid not null references public.jeux (id) on delete cascade,
  plateforme_id uuid not null references public.plateformes (id) on delete cascade,
  identifiant_externe text,           -- ex. « appid » Steam
  cree_le timestamptz not null default now(),
  unique (jeu_id, plateforme_id)
);

-- ---------------------------------------------------------------------
-- 2. DONNÉES PERSONNELLES
-- ---------------------------------------------------------------------

-- Profil : même identifiant que le compte Supabase (1 compte = 1 profil)
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null default '',
  fuseau_horaire text not null default 'Europe/Paris',
  consentement_suivi boolean not null default false,
  consentement_le timestamptz,
  cree_le timestamptz not null default now()
);

create table public.comptes_plateformes (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references public.profils (id) on delete cascade,
  plateforme_id uuid not null references public.plateformes (id),
  identifiant_externe text not null,
  actif boolean not null default true,
  derniere_synchro_le timestamptz,
  cree_le timestamptz not null default now(),
  unique (profil_id, plateforme_id, identifiant_externe)
);

-- Jetons d'accès : JAMAIS lisibles depuis le navigateur (aucune règle d'accès)
create table public.jetons_plateformes (
  id uuid primary key default gen_random_uuid(),
  compte_plateforme_id uuid not null unique references public.comptes_plateformes (id) on delete cascade,
  jeton_acces text not null,
  expire_le timestamptz,
  cree_le timestamptz not null default now()
);

-- Relevés du compteur de temps de jeu (utilisés par le serveur pour déduire les sessions)
create table public.releves_temps (
  id uuid primary key default gen_random_uuid(),
  compte_plateforme_id uuid not null references public.comptes_plateformes (id) on delete cascade,
  jeu_id uuid references public.jeux (id),
  nom_jeu_brut text,
  temps_total_minutes integer not null check (temps_total_minutes >= 0),
  releve_le timestamptz not null default now(),
  cree_le timestamptz not null default now()
);

create table public.sessions_jeu (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references public.profils (id) on delete cascade,
  jeu_id uuid references public.jeux (id),
  nom_jeu_brut text,
  plateforme_id uuid not null references public.plateformes (id),
  compte_plateforme_id uuid references public.comptes_plateformes (id) on delete set null,
  debut timestamptz not null,
  fin timestamptz not null,
  source text not null default 'manuel' check (source in ('auto', 'manuel')),
  identifiant_externe text,
  cree_le timestamptz not null default now(),
  check (fin > debut),
  check (jeu_id is not null or nom_jeu_brut is not null),
  -- empêche d'importer deux fois la même session automatique
  unique (compte_plateforme_id, identifiant_externe)
);

create table public.conseils (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  texte text not null,
  categorie text not null check (categorie in ('pause', 'objectif', 'horaire')),
  version_consignes text not null,
  statut text not null default 'nouveau' check (statut in ('nouveau', 'suivi', 'ignoré')),
  note integer check (note between 1 and 5),
  note_le timestamptz,
  cree_le timestamptz not null default now()
);

create table public.objectifs (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references public.profils (id) on delete cascade,
  conseil_id uuid references public.conseils (id) on delete set null,
  type text not null check (type in ('max_par_semaine', 'pas_apres_heure', 'pause_toutes_les')),
  valeur_minutes integer not null check (valeur_minutes > 0),
  date_debut date not null default current_date,
  date_fin date,
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  check (date_fin is null or date_fin >= date_debut)
);

create table public.rappels (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references public.profils (id) on delete cascade,
  conseil_id uuid references public.conseils (id) on delete set null,
  message text not null,
  heure text not null check (heure ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  jours text not null,
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);

-- Index : accélèrent les recherches les plus fréquentes
create index on public.sessions_jeu (profil_id, debut desc);
create index on public.objectifs (profil_id);
create index on public.conseils (profil_id);
create index on public.rappels (profil_id);
create index on public.comptes_plateformes (profil_id);
create index on public.releves_temps (compte_plateforme_id, releve_le desc);
create index on public.jeux_plateformes (plateforme_id);

-- ---------------------------------------------------------------------
-- 3. PROFIL CRÉÉ AUTOMATIQUEMENT À L'INSCRIPTION (déclencheur)
-- ---------------------------------------------------------------------

create function public.creer_profil_a_l_inscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profils (id, pseudo)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'pseudo', ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger a_l_inscription
  after insert on auth.users
  for each row execute function public.creer_profil_a_l_inscription();

-- ---------------------------------------------------------------------
-- 4. SÉCURITÉ PAR LIGNE (RLS) — activée sur TOUS les tableaux
-- ---------------------------------------------------------------------

alter table public.plateformes          enable row level security;
alter table public.jeux                 enable row level security;
alter table public.jeux_plateformes     enable row level security;
alter table public.profils              enable row level security;
alter table public.comptes_plateformes  enable row level security;
alter table public.jetons_plateformes   enable row level security;
alter table public.releves_temps        enable row level security;
alter table public.sessions_jeu         enable row level security;
alter table public.conseils             enable row level security;
alter table public.objectifs            enable row level security;
alter table public.rappels              enable row level security;

-- Catalogue : lecture pour tout joueur connecté, aucune écriture depuis l'appli
create policy "catalogue lisible" on public.plateformes
  for select to authenticated using (true);
create policy "catalogue lisible" on public.jeux
  for select to authenticated using (true);
create policy "catalogue lisible" on public.jeux_plateformes
  for select to authenticated using (true);

-- Profils : chacun voit et modifie seulement le sien
create policy "voir mon profil" on public.profils
  for select to authenticated using (id = (select auth.uid()));
create policy "modifier mon profil" on public.profils
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Comptes reliés : chacun gère seulement les siens
create policy "mes comptes reliés" on public.comptes_plateformes
  for all to authenticated
  using (profil_id = (select auth.uid())) with check (profil_id = (select auth.uid()));

-- jetons_plateformes et releves_temps : AUCUNE règle = personne depuis le navigateur.
-- Par prudence, on retire aussi tous les droits aux rôles du navigateur.
revoke all on public.jetons_plateformes from anon, authenticated;
revoke all on public.releves_temps from anon, authenticated;

-- Sessions
create policy "voir mes sessions" on public.sessions_jeu
  for select to authenticated using (profil_id = (select auth.uid()));

create policy "ajouter une session manuelle" on public.sessions_jeu
  for insert to authenticated
  with check (
    profil_id = (select auth.uid())
    and source = 'manuel'
    and compte_plateforme_id is null
    and identifiant_externe is null
    and exists (
      select 1 from public.profils p
      where p.id = (select auth.uid()) and p.consentement_suivi
    )
  );

create policy "modifier mes sessions manuelles" on public.sessions_jeu
  for update to authenticated
  using (profil_id = (select auth.uid()) and source = 'manuel')
  with check (
    profil_id = (select auth.uid())
    and source = 'manuel'
    and compte_plateforme_id is null
    and identifiant_externe is null
  );

create policy "supprimer mes sessions" on public.sessions_jeu
  for delete to authenticated using (profil_id = (select auth.uid()));

-- Objectifs : chacun gère seulement les siens
create policy "mes objectifs" on public.objectifs
  for all to authenticated
  using (profil_id = (select auth.uid()))
  with check (
    profil_id = (select auth.uid())
    and (
      conseil_id is null
      or exists (select 1 from public.conseils c
                 where c.id = conseil_id and c.profil_id = (select auth.uid()))
    )
  );

-- Conseils : le joueur lit les siens et ne change que statut + note
create policy "voir mes conseils" on public.conseils
  for select to authenticated using (profil_id = (select auth.uid()));
create policy "réagir à mes conseils" on public.conseils
  for update to authenticated
  using (profil_id = (select auth.uid())) with check (profil_id = (select auth.uid()));
revoke insert, update, delete on public.conseils from anon, authenticated;
grant update (statut, note, note_le) on public.conseils to authenticated;

-- Rappels : chacun gère seulement les siens
create policy "mes rappels" on public.rappels
  for all to authenticated
  using (profil_id = (select auth.uid()))
  with check (
    profil_id = (select auth.uid())
    and (
      conseil_id is null
      or exists (select 1 from public.conseils c
                 where c.id = conseil_id and c.profil_id = (select auth.uid()))
    )
  );

-- Personne de non connecté n'accède aux données personnelles
revoke all on public.profils, public.comptes_plateformes, public.sessions_jeu,
              public.conseils, public.objectifs, public.rappels from anon;
