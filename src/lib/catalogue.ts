import type { SupabaseClient } from "@supabase/supabase-js";

export type Plateforme = { id: string; nom: string };
export type Jeu = { id: string; nom: string; image_url: string | null };
export type Disponibilite = { jeu_id: string; plateforme_id: string };

// Charge le catalogue commun (plateformes, jeux, et quel jeu existe sur quelle plateforme)
export async function chargerCatalogue(supabase: SupabaseClient) {
  const [plateformes, jeux, dispo] = await Promise.all([
    supabase.from("plateformes").select("id, nom").order("nom"),
    supabase.from("jeux").select("id, nom, image_url").order("nom"),
    supabase.from("jeux_plateformes").select("jeu_id, plateforme_id"),
  ]);
  return {
    plateformes: (plateformes.data ?? []) as Plateforme[],
    jeux: (jeux.data ?? []) as Jeu[],
    disponibilites: (dispo.data ?? []) as Disponibilite[],
  };
}
