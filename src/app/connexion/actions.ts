"use server";
// « Actions serveur » : des fonctions exécutées sur le serveur quand on envoie un formulaire.

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

function retour(mode: string, message: string): never {
  redirect(`/connexion?mode=${mode}&erreur=${encodeURIComponent(message)}`);
}

export async function seConnecter(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const motDePasse = String(formData.get("mot_de_passe") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
  if (error) retour("connexion", "E-mail ou mot de passe incorrect.");

  redirect("/tableau-de-bord");
}

export async function sInscrire(formData: FormData) {
  const pseudo = String(formData.get("pseudo") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const motDePasse = String(formData.get("mot_de_passe") ?? "");

  if (pseudo.length < 2 || pseudo.length > 30) retour("inscription", "Le pseudo doit faire entre 2 et 30 caractères.");
  if (motDePasse.length < 8) retour("inscription", "Le mot de passe doit faire au moins 8 caractères.");

  const supabase = await createClient();
  const origine = (await headers()).get("origin") ?? "";

  const { data, error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: {
      data: { pseudo }, // récupéré par le déclencheur pour remplir profils.pseudo
      emailRedirectTo: `${origine}/auth/confirmation`,
    },
  });
  if (error) retour("inscription", `Inscription impossible : ${error.message}`);

  // Si la confirmation par e-mail est activée dans Supabase, il n'y a pas encore de session.
  if (!data.session) {
    redirect("/connexion?mode=connexion&info=verifie-email");
  }
  redirect("/consentement");
}

export async function seDeconnecter() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
