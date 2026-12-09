import { chargerProfil, texte } from "@/lib/profil";
import { Bandeau, Page } from "@/components/Navigation";
import { enregistrerProfil, retirerConsentement } from "./actions";

const FUSEAUX_COURANTS = [
  "Europe/Paris",
  "Europe/Brussels",
  "Europe/Zurich",
  "Europe/London",
  "America/Montreal",
  "America/Martinique",
  "America/Guadeloupe",
  "Indian/Reunion",
  "Pacific/Noumea",
  "Africa/Casablanca",
  "Africa/Dakar",
  "Africa/Abidjan",
];

export default async function PageProfil({ searchParams }: PageProps<"/profil">) {
  const { profil, user } = await chargerProfil();
  const params = await searchParams;
  const erreur = texte(params.erreur);
  const ok = texte(params.ok);

  const fuseaux = FUSEAUX_COURANTS.includes(profil.fuseau_horaire)
    ? FUSEAUX_COURANTS
    : [profil.fuseau_horaire, ...FUSEAUX_COURANTS];

  return (
    <Page pseudo={profil.pseudo} actif="/profil" titre="Mon profil">
      {erreur && <Bandeau type="erreur">{erreur}</Bandeau>}
      {ok && <Bandeau type="ok">Profil enregistré.</Bandeau>}

      <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
        <form action={enregistrerProfil} className="carte space-y-4">
          <div>
            <span className="etiquette">E-mail</span>
            <p className="text-doux">{user.email}</p>
          </div>
          <div>
            <label htmlFor="pseudo" className="etiquette">Pseudo</label>
            <input id="pseudo" name="pseudo" defaultValue={profil.pseudo} required minLength={2} maxLength={30} className="champ" />
          </div>
          <div>
            <label htmlFor="fuseau" className="etiquette">Fuseau horaire</label>
            <select id="fuseau" name="fuseau_horaire" defaultValue={profil.fuseau_horaire} className="champ">
              {fuseaux.map((f) => (
                <option key={f} value={f}>{f.replace("_", " ")}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-doux">
              Sert à savoir si tu joues le matin, le soir ou la nuit, chez toi.
            </p>
          </div>
          <button className="bouton">Enregistrer</button>
        </form>

        <div className="carte space-y-3 text-sm">
          <h2 className="font-semibold">Consentement</h2>
          <p className="text-doux">
            Donné le{" "}
            {profil.consentement_le
              ? new Date(profil.consentement_le).toLocaleDateString("fr-FR", { timeZone: profil.fuseau_horaire })
              : "—"}
            .
          </p>
          <form action={retirerConsentement}>
            <button className="bouton-danger -ml-3">Retirer mon consentement</button>
          </form>
          <p className="text-xs text-doux">Tu ne pourras plus ajouter de sessions tant que tu ne l&apos;auras pas redonné.</p>
        </div>
      </div>
    </Page>
  );
}
