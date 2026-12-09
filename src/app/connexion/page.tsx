import Link from "next/link";
import { seConnecter, sInscrire } from "./actions";
import { Bandeau } from "@/components/Navigation";
import { texte } from "@/lib/profil";

export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const params = await searchParams;
  const inscription = texte(params.mode) === "inscription";
  const erreur = texte(params.erreur);
  const info = texte(params.info);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <p className="mb-1 text-center text-2xl font-semibold text-marque">PlayBalance</p>
      <p className="mb-8 text-center text-doux">Suis ton temps de jeu et trouve ton équilibre.</p>

      <div className="carte">
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-fond p-1 text-sm">
          <Link
            href="/connexion?mode=connexion"
            className={`rounded-md py-2 text-center ${!inscription ? "bg-white font-medium shadow-sm" : "text-doux"}`}
          >
            Se connecter
          </Link>
          <Link
            href="/connexion?mode=inscription"
            className={`rounded-md py-2 text-center ${inscription ? "bg-white font-medium shadow-sm" : "text-doux"}`}
          >
            Créer un compte
          </Link>
        </div>

        {erreur && <Bandeau type="erreur">{erreur}</Bandeau>}
        {info === "verifie-email" && (
          <Bandeau type="ok">Compte créé ! Clique sur le lien reçu par e-mail, puis connecte-toi.</Bandeau>
        )}
        {info === "lien-invalide" && <Bandeau type="erreur">Ce lien de confirmation n&apos;est plus valide.</Bandeau>}

        <form action={inscription ? sInscrire : seConnecter} className="space-y-4">
          {inscription && (
            <div>
              <label htmlFor="pseudo" className="etiquette">Pseudo</label>
              <input id="pseudo" name="pseudo" required minLength={2} maxLength={30} className="champ" placeholder="Lea_42" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="etiquette">E-mail</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="champ" />
          </div>
          <div>
            <label htmlFor="mot_de_passe" className="etiquette">Mot de passe</label>
            <input
              id="mot_de_passe"
              name="mot_de_passe"
              type="password"
              required
              minLength={inscription ? 8 : undefined}
              autoComplete={inscription ? "new-password" : "current-password"}
              className="champ"
            />
            {inscription && <p className="mt-1 text-xs text-doux">8 caractères minimum.</p>}
          </div>
          <button className="bouton w-full">{inscription ? "Créer mon compte" : "Se connecter"}</button>
        </form>
      </div>
    </main>
  );
}
