import { redirect } from "next/navigation";
import { chargerProfil } from "@/lib/profil";
import { donnerConsentement } from "./actions";
import { seDeconnecter } from "@/app/connexion/actions";

export default async function PageConsentement() {
  const { profil } = await chargerProfil({ exigerConsentement: false });
  if (profil.consentement_suivi) redirect("/tableau-de-bord");

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-10">
      <div className="carte space-y-4">
        <h1 className="text-xl font-semibold">Bienvenue {profil.pseudo} 👋</h1>
        <p>
          Pour t&apos;aider à équilibrer ton temps de jeu, PlayBalance a besoin d&apos;enregistrer tes
          sessions : quel jeu, sur quelle plateforme, quand et combien de temps.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-doux">
          <li>Ces données sont personnelles : toi seul peux les voir.</li>
          <li>Tu peux modifier ou supprimer tes sessions à tout moment.</li>
          <li>Supprimer ton compte efface toutes tes données.</li>
          <li>PlayBalance n&apos;est pas un dispositif médical et ne remplace pas un professionnel de santé.</li>
        </ul>
        <form action={donnerConsentement} className="space-y-4">
          <label className="flex items-start gap-3 rounded-lg bg-fond p-3 text-sm">
            <input type="checkbox" name="accord" required className="mt-0.5 h-4 w-4 accent-marque" />
            <span>J&apos;accepte que PlayBalance enregistre et analyse mon temps de jeu.</span>
          </label>
          <button className="bouton w-full">Continuer</button>
        </form>
        <form action={seDeconnecter}>
          <button className="w-full text-center text-sm text-doux underline">Refuser et me déconnecter</button>
        </form>
      </div>
    </main>
  );
}
