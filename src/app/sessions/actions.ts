"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { chargerProfil } from "@/lib/profil";
import { champVersDate } from "@/lib/temps";

type Saisie = { plateforme_id: string; jeu_id: string; debut: Date; fin: Date };

function erreur(chemin: string, message: string): never {
  const separateur = chemin.includes("?") ? "&" : "?";
  redirect(`${chemin}${separateur}erreur=${encodeURIComponent(message)}`);
}

// Lit et vérifie le formulaire. La fin est calculée : début + durée.
function lireFormulaire(formData: FormData, fuseau: string, chemin: string): Saisie {
  const plateforme_id = String(formData.get("plateforme_id") ?? "");
  const jeu_id = String(formData.get("jeu_id") ?? "");
  const debut = champVersDate(String(formData.get("debut") ?? ""), fuseau);
  const heures = Number(formData.get("heures") ?? 0);
  const minutes = Number(formData.get("minutes") ?? 0);

  if (!plateforme_id || !jeu_id) erreur(chemin, "Choisis une plateforme et un jeu.");
  if (!debut) erreur(chemin, "La date de début est invalide.");
  if (!Number.isInteger(heures) || !Number.isInteger(minutes) || heures < 0 || minutes < 0 || minutes > 59) {
    erreur(chemin, "La durée est invalide.");
  }
  const total = heures * 60 + minutes;
  if (total < 1) erreur(chemin, "La durée doit être d'au moins 1 minute.");
  if (total > 24 * 60) erreur(chemin, "Une session ne peut pas dépasser 24 heures.");

  const fin = new Date(debut.getTime() + total * 60000);
  if (fin.getTime() > Date.now() + 5 * 60000) erreur(chemin, "Une session ne peut pas se terminer dans le futur.");

  return { plateforme_id, jeu_id, debut, fin };
}

// Le jeu doit vraiment exister sur la plateforme choisie
async function verifierDisponibilite(
  supabase: Awaited<ReturnType<typeof chargerProfil>>["supabase"],
  s: Saisie,
  chemin: string,
) {
  const { data } = await supabase
    .from("jeux_plateformes")
    .select("id")
    .eq("jeu_id", s.jeu_id)
    .eq("plateforme_id", s.plateforme_id)
    .maybeSingle();
  if (!data) erreur(chemin, "Ce jeu n'est pas disponible sur cette plateforme.");
}

// Y a-t-il une autre session qui se chevauche avec celle-ci ?
async function chevauche(
  supabase: Awaited<ReturnType<typeof chargerProfil>>["supabase"],
  s: Saisie,
  saufId?: string,
) {
  let requete = supabase
    .from("sessions_jeu")
    .select("id", { count: "exact", head: true })
    .lt("debut", s.fin.toISOString())
    .gt("fin", s.debut.toISOString());
  if (saufId) requete = requete.neq("id", saufId);
  const { count } = await requete;
  return (count ?? 0) > 0;
}

export async function ajouterSession(formData: FormData) {
  const { supabase, profil } = await chargerProfil();
  const chemin = "/sessions/nouvelle";
  const s = lireFormulaire(formData, profil.fuseau_horaire, chemin);
  await verifierDisponibilite(supabase, s, chemin);
  const conflit = await chevauche(supabase, s);

  const { error } = await supabase.from("sessions_jeu").insert({
    profil_id: profil.id,
    plateforme_id: s.plateforme_id,
    jeu_id: s.jeu_id,
    debut: s.debut.toISOString(),
    fin: s.fin.toISOString(),
    source: "manuel",
  });
  if (error) erreur(chemin, "Enregistrement impossible, réessaie.");

  revalidatePath("/sessions");
  redirect(`/sessions?info=${conflit ? "ajoutee-chevauchement" : "ajoutee"}`);
}

export async function modifierSession(formData: FormData) {
  const { supabase, profil } = await chargerProfil();
  const id = String(formData.get("id") ?? "");
  const chemin = `/sessions/${id}`;
  const s = lireFormulaire(formData, profil.fuseau_horaire, chemin);
  await verifierDisponibilite(supabase, s, chemin);
  const conflit = await chevauche(supabase, s, id);

  // La règle de sécurité refuse la modification si la session n'est pas à moi ou n'est pas manuelle
  const { data, error } = await supabase
    .from("sessions_jeu")
    .update({
      plateforme_id: s.plateforme_id,
      jeu_id: s.jeu_id,
      debut: s.debut.toISOString(),
      fin: s.fin.toISOString(),
    })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) erreur(chemin, "Modification impossible.");

  revalidatePath("/sessions");
  redirect(`/sessions?info=${conflit ? "modifiee-chevauchement" : "modifiee"}`);
}

export async function supprimerSession(formData: FormData) {
  const { supabase } = await chargerProfil();
  const id = String(formData.get("id") ?? "");
  await supabase.from("sessions_jeu").delete().eq("id", id);
  revalidatePath("/sessions");
  redirect("/sessions?info=supprimee");
}
