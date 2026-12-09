-- =====================================================================
-- PlayBalance — remplissage du catalogue (6 plateformes, 20 jeux)
-- À coller dans Supabase > SQL Editor APRÈS 0001_tableaux_et_securite.sql
-- Tu peux le relancer sans risque : il n'ajoute pas de doublons.
-- =====================================================================

insert into public.plateformes (nom, detection_auto_disponible) values
  ('Steam (PC)', false),
  ('PlayStation', false),
  ('Xbox', false),
  ('Nintendo Switch', false),
  ('Android', false),
  ('iOS', false)
on conflict (nom) do nothing;
-- detection_auto_disponible passera à « true » pour Steam au ticket T10.

insert into public.jeux (nom, genre) values
  ('Fortnite', 'Battle royale'),
  ('Minecraft', 'Bac à sable'),
  ('Counter-Strike 2', 'Tir tactique'),
  ('Dota 2', 'MOBA'),
  ('Apex Legends', 'Battle royale'),
  ('Rocket League', 'Sport'),
  ('Elden Ring', 'Action-RPG'),
  ('Baldur''s Gate 3', 'RPG'),
  ('Stardew Valley', 'Simulation'),
  ('Grand Theft Auto V', 'Action-aventure'),
  ('Cyberpunk 2077', 'Action-RPG'),
  ('Hades', 'Rogue-like'),
  ('The Witcher 3', 'RPG'),
  ('EA Sports FC', 'Sport'),
  ('Mario Kart 8 Deluxe', 'Course'),
  ('Animal Crossing: New Horizons', 'Simulation'),
  ('Genshin Impact', 'Action-RPG'),
  ('Clash Royale', 'Stratégie'),
  ('Brawl Stars', 'Action'),
  ('Candy Crush Saga', 'Puzzle')
on conflict (nom) do nothing;

-- Disponibilité des jeux par plateforme (+ numéro Steam « appid » quand il est connu)
insert into public.jeux_plateformes (jeu_id, plateforme_id, identifiant_externe)
select j.id, p.id, d.identifiant_externe
from (values
  ('Fortnite', 'PlayStation', null), ('Fortnite', 'Xbox', null), ('Fortnite', 'Nintendo Switch', null), ('Fortnite', 'Android', null),
  ('Minecraft', 'PlayStation', null), ('Minecraft', 'Xbox', null), ('Minecraft', 'Nintendo Switch', null), ('Minecraft', 'Android', null), ('Minecraft', 'iOS', null),
  ('Counter-Strike 2', 'Steam (PC)', '730'),
  ('Dota 2', 'Steam (PC)', '570'),
  ('Apex Legends', 'Steam (PC)', '1172470'), ('Apex Legends', 'PlayStation', null), ('Apex Legends', 'Xbox', null),
  ('Rocket League', 'Steam (PC)', '252950'), ('Rocket League', 'PlayStation', null), ('Rocket League', 'Xbox', null), ('Rocket League', 'Nintendo Switch', null),
  ('Elden Ring', 'Steam (PC)', '1245620'), ('Elden Ring', 'PlayStation', null), ('Elden Ring', 'Xbox', null),
  ('Baldur''s Gate 3', 'Steam (PC)', '1086940'), ('Baldur''s Gate 3', 'PlayStation', null), ('Baldur''s Gate 3', 'Xbox', null),
  ('Stardew Valley', 'Steam (PC)', '413150'), ('Stardew Valley', 'PlayStation', null), ('Stardew Valley', 'Xbox', null), ('Stardew Valley', 'Nintendo Switch', null), ('Stardew Valley', 'Android', null), ('Stardew Valley', 'iOS', null),
  ('Grand Theft Auto V', 'Steam (PC)', '271590'), ('Grand Theft Auto V', 'PlayStation', null), ('Grand Theft Auto V', 'Xbox', null),
  ('Cyberpunk 2077', 'Steam (PC)', '1091500'), ('Cyberpunk 2077', 'PlayStation', null), ('Cyberpunk 2077', 'Xbox', null),
  ('Hades', 'Steam (PC)', '1145360'), ('Hades', 'PlayStation', null), ('Hades', 'Xbox', null), ('Hades', 'Nintendo Switch', null),
  ('The Witcher 3', 'Steam (PC)', '292030'), ('The Witcher 3', 'PlayStation', null), ('The Witcher 3', 'Xbox', null), ('The Witcher 3', 'Nintendo Switch', null),
  ('EA Sports FC', 'Steam (PC)', null), ('EA Sports FC', 'PlayStation', null), ('EA Sports FC', 'Xbox', null), ('EA Sports FC', 'Nintendo Switch', null),
  ('Mario Kart 8 Deluxe', 'Nintendo Switch', null),
  ('Animal Crossing: New Horizons', 'Nintendo Switch', null),
  ('Genshin Impact', 'PlayStation', null), ('Genshin Impact', 'Android', null), ('Genshin Impact', 'iOS', null),
  ('Clash Royale', 'Android', null), ('Clash Royale', 'iOS', null),
  ('Brawl Stars', 'Android', null), ('Brawl Stars', 'iOS', null),
  ('Candy Crush Saga', 'Android', null), ('Candy Crush Saga', 'iOS', null)
) as d (jeu, plateforme, identifiant_externe)
join public.jeux j on j.nom = d.jeu
join public.plateformes p on p.nom = d.plateforme
on conflict (jeu_id, plateforme_id) do nothing;
