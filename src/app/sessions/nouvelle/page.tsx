import Link from "next/link";
import { chargerProfil, texte } from "@/lib/profil";
import { chargerCatalogue } from "@/lib/catalogue";
import { Bandeau, Page } from "@/components/Navigation";
import { FormulaireSession } from "@/components/FormulaireSession";
import { ajouterSession } from "../actions";
import { dateVersChamp } from "@/lib/temps";

export default async function NouvelleSession({ searchParams }: PageProps<"/sessions/nouvelle">) {
  const { supabase, profil } = await chargerProfil();
  const catalogue = await chargerCatalogue(supabase);
  const erreur = texte((await searchParams).erreur);


  return (
    <Page pseudo={profil.pseudo} actif="/sessions" titre="Ajouter une session">
      <Link href="/sessions" className="mb-4 inline-block text-sm text-doux hover:text-encre">← Retour aux sessions</Link>
      {erreur && <Bandeau type="erreur">{erreur}</Bandeau>}
      <FormulaireSession
        action={ajouterSession}
        {...catalogue}
        valeurs={{ debut: dateVersChamp(ilYaUneHeure(), profil.fuseau_horaire) }}
        libelleBouton="Ajouter la session"
      />
    </Page>
  );
}

// Valeur proposée par défaut : il y a une heure
function ilYaUneHeure() {
  return new Date(Date.now() - 60 * 60000);
}
