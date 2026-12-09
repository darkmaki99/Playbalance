"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { chargerProfil } from "@/lib/profil";
import type { TypeObjectif } from "@/lib/objectifs";

function erreur(message: string): never {
  redirect(`/objectifs?erreur=${encodeURIComponent(message)}`);
}

export async function ajouterObjectif(formData: FormData) {
  const { supabase, profil } = await chargerProfil();
  const type = String(formData.get("type") ?? "") as TypeObjectif;
  const dateDebut = String(formData.get("date_debut") ?? "");
  const dateFin = String(formData.get("date_fin") ?? "") || null;

  // La valeur est saisie différemment selon le type, mais toujours stockée en minutes
  let valeur = 0;
  if (type === "max_par_semaine") {
    valeur = Math.round(Number(formData.get("heures_semaine") ?? 0) * 60);
    if (!(valeur > 0 && valeur <= 7 * 24 * 60)) erreur("Indique un nombre d'heures par semaine valide.");
  } else if (type === "pas_apres_heure") {
    const m = /^(\d{2}):(\d{2})$/.exec(String(formData.get("heure_limite") ?? ""));
    if (!m) erreur("Indique une heure limite valide.");
    valeur = Number(m[1]) * 60 + Number(m[2]);
    if (valeur === 0) valeur = 24 * 60; // minuit
  } else if (type === "pause_toutes_les") {
    valeur = Math.round(Number(formData.get("minutes_pause") ?? 0));
    if (!(valeur >= 10 && valeur <= 600)) erreur("La pause doit revenir toutes les 10 à 600 minutes.");
  } else {
    erreur("Choisis un type d'objectif.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateDebut)) erreur("La date de début est invalide.");
  if (dateFin && dateFin < dateDebut) erreur("La date de fin doit être après la date de début.");

  const { error } = await supabase.from("objectifs").insert({
    profil_id: profil.id,
    type,
    valeur_minutes: valeur,
    date_debut: dateDebut,
    date_fin: dateFin,
  });
  if (error) erreur("Enregistrement impossible, réessaie.");

  revalidatePath("/objectifs");
  redirect("/objectifs?info=ajoute");
}

export async function basculerObjectif(formData: FormData) {
  const { supabase } = await chargerProfil();
  const id = String(formData.get("id") ?? "");
  const actif = formData.get("actif") === "true";
  await supabase.from("objectifs").update({ actif: !actif }).eq("id", id);
  revalidatePath("/objectifs");
  redirect(`/objectifs?info=${actif ? "pause" : "reactive"}`);
}

export async function supprimerObjectif(formData: FormData) {
  const { supabase } = await chargerProfil();
  const id = String(formData.get("id") ?? "");
  await supabase.from("objectifs").delete().eq("id", id);
  revalidatePath("/objectifs");
  redirect("/objectifs?info=supprime");
}
