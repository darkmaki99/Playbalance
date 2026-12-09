import { chargerProfil, texte } from "@/lib/profil";
import { Bandeau, Page } from "@/components/Navigation";
import { FormulaireObjectif } from "@/components/FormulaireObjectif";
import { decrireObjectif, enVigueur, type Objectif } from "@/lib/objectifs";
import { partiesLocales } from "@/lib/temps";
import { ajouterObjectif, basculerObjectif, supprimerObjectif } from "./actions";

const MESSAGES: Record<string, string> = {
  ajoute: "Objectif créé.",
  pause: "Objectif mis en pause.",
  reactive: "Objectif réactivé.",
  supprime: "Objectif supprimé.",
};

function formaterJour(iso: string) {
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
}

export default async function PageObjectifs({ searchParams }: PageProps<"/objectifs">) {
  const { supabase, profil } = await chargerProfil();
  const params = await searchParams;
  const erreur = texte(params.erreur);
  const message = MESSAGES[texte(params.info)];

  const p = partiesLocales(new Date(), profil.fuseau_horaire);
  const aujourdhui = `${p.annee}-${String(p.mois).padStart(2, "0")}-${String(p.jour).padStart(2, "0")}`;

  const { data } = await supabase
    .from("objectifs")
    .select("id, type, valeur_minutes, date_debut, date_fin, actif")
    .order("cree_le", { ascending: false });
  const objectifs = (data ?? []) as Objectif[];

  return (
    <Page pseudo={profil.pseudo} actif="/objectifs" titre="Mes objectifs">
      {erreur && <Bandeau type="erreur">{erreur}</Bandeau>}
      {message && <Bandeau type="ok">{message}</Bandeau>}

      <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
        <section>
          {objectifs.length === 0 ? (
            <div className="carte text-center text-doux">
              Pas encore d&apos;objectif. Commence petit : par exemple 1 h de moins que ta semaine habituelle.
            </div>
          ) : (
            <ul className="space-y-3">
              {objectifs.map((o) => {
                const actuel = enVigueur(o, aujourdhui);
                return (
                  <li key={o.id} className="carte flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{decrireObjectif(o)}</p>
                      <p className="text-sm text-doux">
                        Depuis le {formaterJour(o.date_debut)}
                        {o.date_fin ? ` jusqu'au ${formaterJour(o.date_fin)}` : ", sans date de fin"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        actuel ? "bg-marque-clair text-marque-fonce" : "bg-fond text-doux"
                      }`}
                    >
                      {actuel ? "En cours" : o.actif ? "Hors période" : "En pause"}
                    </span>
                    <div className="flex w-full justify-end gap-1 sm:w-auto">
                      <form action={basculerObjectif}>
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="actif" value={String(o.actif)} />
                        <button className="rounded-md px-3 py-2 text-sm text-doux hover:bg-fond hover:text-encre">
                          {o.actif ? "Mettre en pause" : "Réactiver"}
                        </button>
                      </form>
                      <form action={supprimerObjectif}>
                        <input type="hidden" name="id" value={o.id} />
                        <button className="bouton-danger">Supprimer</button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <FormulaireObjectif action={ajouterObjectif} aujourdhui={aujourdhui} />
      </div>
    </Page>
  );
}
