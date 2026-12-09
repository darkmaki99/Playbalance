"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { chargerProfil } from "@/lib/profil";
import { fuseauValide } from "@/lib/temps";

export async function enregistrerProfil(formData: FormData) {
  const { supabase, profil } = await chargerProfil();
  const pseudo = String(formData.get("pseudo") ?? "").trim();
  const fuseau = String(formData.get("fuseau_horaire") ?? "");

  if (pseudo.length < 2 || pseudo.length > 30) {
    redirect("/profil?erreur=" + encodeURIComponent("Le pseudo doit faire entre 2 et 30 caractères."));
  }
  if (!fuseauValide(fuseau)) {
    redirect("/profil?erreur=" + encodeURIComponent("Fuseau horaire inconnu."));
  }

  const { error } = await supabase
    .from("profils")
    .update({ pseudo, fuseau_horaire: fuseau })
    .eq("id", profil.id);
  if (error) redirect("/profil?erreur=" + encodeURIComponent("Enregistrement impossible, réessaie."));

  revalidatePath("/", "layout");
  redirect("/profil?ok=1");
}

export async function retirerConsentement() {
  const { supabase, profil } = await chargerProfil();
  await supabase
    .from("profils")
    .update({ consentement_suivi: false, consentement_le: null })
    .eq("id", profil.id);
  redirect("/consentement");
}
