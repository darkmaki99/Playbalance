// Récupère le joueur connecté et son profil.
// Si le joueur n'a pas encore donné son consentement, il est envoyé vers /consentement.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profil = {
  id: string;
  pseudo: string;
  fuseau_horaire: string;
  consentement_suivi: boolean;
  consentement_le: string | null;
};

export async function chargerProfil(options: { exigerConsentement?: boolean } = {}) {
  const { exigerConsentement = true } = options;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const { data: profil } = await supabase
    .from("profils")
    .select("id, pseudo, fuseau_horaire, consentement_suivi, consentement_le")
    .eq("id", user.id)
    .single<Profil>();

  if (!profil) {
    // Ne devrait pas arriver : le déclencheur crée le profil à l'inscription.
    throw new Error("Profil introuvable. Vérifie que le ticket T1 a bien été exécuté dans Supabase.");
  }

  if (exigerConsentement && !profil.consentement_suivi) redirect("/consentement");

  return { supabase, user, profil };
}

// Lit un paramètre d'URL qui peut être une chaîne ou une liste
export function texte(valeur: string | string[] | undefined): string {
  return Array.isArray(valeur) ? (valeur[0] ?? "") : (valeur ?? "");
}
