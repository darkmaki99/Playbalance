import Link from "next/link";
import { notFound } from "next/navigation";
import { chargerProfil, texte } from "@/lib/profil";
import { chargerCatalogue } from "@/lib/catalogue";
import { Bandeau, Page } from "@/components/Navigation";
import { FormulaireSession } from "@/components/FormulaireSession";
import { modifierSession, supprimerSession } from "../actions";
import { dateVersChamp, dureeMinutes } from "@/lib/temps";

export default async function ModifierSession({ params, searchParams }: PageProps<"/sessions/[id]">) {
  const { id } = await params;
  const erreur = texte((await searchParams).erreur);
  const { supabase, profil } = await chargerProfil();

  // Grâce à la sécurité par ligne, une session d'un autre joueur est tout simplement introuvable.
  const { data: session } = await supabase
    .from("sessions_jeu")
    .select("id, plateforme_id, jeu_id, debut, fin, source")
    .eq("id", id)
    .maybeSingle();
  if (!session) notFound();

  const catalogue = await chargerCatalogue(supabase);
  const duree = dureeMinutes(new Date(session.debut), new Date(session.fin));

  return (
    <Page pseudo={profil.pseudo} actif="/sessions" titre="Modifier la session">
      <Link href="/sessions" className="mb-4 inline-block text-sm text-doux hover:text-encre">← Retour aux sessions</Link>
      {erreur && <Bandeau type="erreur">{erreur}</Bandeau>}

      {session.source === "auto" ? (
        <Bandeau type="alerte">Cette session a été détectée automatiquement : tu peux la supprimer, mais pas la modifier.</Bandeau>
      ) : (
        <FormulaireSession
          action={modifierSession}
          {...catalogue}
          valeurs={{
            id: session.id,
            plateforme_id: session.plateforme_id,
            jeu_id: session.jeu_id ?? "",
            debut: dateVersChamp(new Date(session.debut), profil.fuseau_horaire),
            heures: Math.floor(duree / 60),
            minutes: duree % 60,
          }}
          libelleBouton="Enregistrer les modifications"
        />
      )}

      <form action={supprimerSession} className="mt-4">
        <input type="hidden" name="id" value={session.id} />
        <button className="bouton-danger">Supprimer cette session</button>
      </form>
    </Page>
  );
}
