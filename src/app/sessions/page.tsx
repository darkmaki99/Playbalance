import Link from "next/link";
import { chargerProfil, texte } from "@/lib/profil";
import { Bandeau, Page } from "@/components/Navigation";
import { debutMois, debutSemaine, dureeMinutes, formaterDateHeure, formaterDuree } from "@/lib/temps";
import { supprimerSession } from "./actions";

const MESSAGES: Record<string, { type: "ok" | "alerte"; texte: string }> = {
  ajoutee: { type: "ok", texte: "Session ajoutée." },
  modifiee: { type: "ok", texte: "Session modifiée." },
  supprimee: { type: "ok", texte: "Session supprimée." },
  "ajoutee-chevauchement": {
    type: "alerte",
    texte: "Session ajoutée, mais attention : elle chevauche une autre session. Vérifie que ce n'est pas un doublon.",
  },
  "modifiee-chevauchement": {
    type: "alerte",
    texte: "Session modifiée, mais attention : elle chevauche une autre session. Vérifie que ce n'est pas un doublon.",
  },
};

type Ligne = {
  id: string;
  debut: string;
  fin: string;
  source: "auto" | "manuel";
  nom_jeu_brut: string | null;
  jeux: { nom: string; image_url: string | null } | null;
  plateformes: { nom: string } | null;
};

export default async function PageSessions({ searchParams }: PageProps<"/sessions">) {
  const { supabase, profil } = await chargerProfil();
  const params = await searchParams;
  const recherche = texte(params.q).trim().slice(0, 60);
  const periode = texte(params.periode) || "tout";
  const message = MESSAGES[texte(params.info)];
  const fuseau = profil.fuseau_horaire;

  // Recherche : « !inner » ne garde que les sessions dont le jeu correspond
  let requete = supabase
    .from("sessions_jeu")
    .select(
      `id, debut, fin, source, nom_jeu_brut, jeux${recherche ? "!inner" : ""}(nom, image_url), plateformes(nom)`,
    )
    .order("debut", { ascending: false })
    .limit(200);

  if (recherche) {
    const motif = recherche.replace(/[\\%_]/g, (c) => `\\${c}`);
    requete = requete.ilike("jeux.nom", `%${motif}%`);
  }
  if (periode === "semaine") requete = requete.gte("debut", debutSemaine(new Date(), fuseau).toISOString());
  if (periode === "mois") requete = requete.gte("debut", debutMois(new Date(), fuseau).toISOString());

  const { data, error } = await requete;
  const sessions = (data ?? []) as unknown as Ligne[];
  const total = sessions.reduce((s, l) => s + dureeMinutes(new Date(l.debut), new Date(l.fin)), 0);
  const filtreActif = recherche !== "" || periode !== "tout";

  return (
    <Page pseudo={profil.pseudo} actif="/sessions" titre="Mes sessions de jeu">
      {message && <Bandeau type={message.type}>{message.texte}</Bandeau>}
      {error && <Bandeau type="erreur">Impossible de charger les sessions.</Bandeau>}

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <form className="flex flex-1 flex-wrap items-end gap-3" role="search">
          <div className="min-w-48 flex-1">
            <label htmlFor="q" className="etiquette">Rechercher un jeu</label>
            <input id="q" name="q" defaultValue={recherche} placeholder="ex. fort" className="champ" />
          </div>
          <div>
            <label htmlFor="periode" className="etiquette">Période</label>
            <select id="periode" name="periode" defaultValue={periode} className="champ">
              <option value="tout">Tout</option>
              <option value="semaine">Cette semaine</option>
              <option value="mois">Ce mois-ci</option>
            </select>
          </div>
          <button className="bouton-secondaire">Rechercher</button>
          {filtreActif && (
            <Link href="/sessions" className="py-2 text-sm text-doux underline">Effacer</Link>
          )}
        </form>
        <Link href="/sessions/nouvelle" className="bouton">+ Ajouter une session</Link>
      </div>

      {sessions.length > 0 && (
        <p className="mb-3 text-sm text-doux">
          {sessions.length} session{sessions.length > 1 ? "s" : ""} · {formaterDuree(total)} au total
        </p>
      )}

      {sessions.length === 0 ? (
        <div className="carte text-center text-doux">
          {filtreActif ? "Aucune session ne correspond à ta recherche." : "Aucune session pour l'instant. Ajoute ta première !"}
        </div>
      ) : (
        <ul className="divide-y divide-trait overflow-hidden rounded-xl border border-trait bg-carte">
          {sessions.map((s) => {
            const nom = s.jeux?.nom ?? s.nom_jeu_brut ?? "Jeu inconnu";
            return (
              <li key={s.id} className="flex items-center gap-4 px-4 py-3">
                <Jaquette nom={nom} image={s.jeux?.image_url ?? null} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{nom}</p>
                  <p className="text-sm text-doux">
                    {s.plateformes?.nom} · {formaterDateHeure(new Date(s.debut), fuseau)}
                    {s.source === "auto" && (
                      <span className="ml-2 rounded bg-marque-clair px-1.5 py-0.5 text-xs text-marque-fonce">auto</span>
                    )}
                  </p>
                </div>
                <span className="whitespace-nowrap font-medium tabular-nums">
                  {formaterDuree(dureeMinutes(new Date(s.debut), new Date(s.fin)))}
                </span>
                <div className="flex items-center">
                  {s.source === "manuel" && (
                    <Link href={`/sessions/${s.id}`} className="rounded-md px-3 py-2 text-sm text-doux hover:bg-fond hover:text-encre">
                      Modifier
                    </Link>
                  )}
                  <form action={supprimerSession}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="bouton-danger" aria-label={`Supprimer la session ${nom}`}>Supprimer</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}

// Jaquette du jeu, ou son initiale si aucune image n'est enregistrée
function Jaquette({ nom, image }: { nom: string; image: string | null }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" className="h-12 w-12 rounded-lg object-cover" />;
  }
  return (
    <div aria-hidden className="flex h-12 w-12 items-center justify-center rounded-lg bg-marque-clair text-lg font-semibold text-marque-fonce">
      {nom.charAt(0).toUpperCase()}
    </div>
  );
}
