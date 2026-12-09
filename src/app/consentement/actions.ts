"use server";

import { redirect } from "next/navigation";
import { chargerProfil } from "@/lib/profil";

export async function donnerConsentement(formData: FormData) {
  if (formData.get("accord") !== "on") redirect("/consentement");

  const { supabase, profil } = await chargerProfil({ exigerConsentement: false });

  // Fuseau horaire du serveur par défaut ; le joueur peut le changer dans son profil.
  await supabase
    .from("profils")
    .update({ consentement_suivi: true, consentement_le: new Date().toISOString() })
    .eq("id", profil.id);

  redirect("/tableau-de-bord");
}
