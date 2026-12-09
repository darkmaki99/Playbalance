import Link from "next/link";
import { chargerProfil } from "@/lib/profil";
import { Page } from "@/components/Navigation";
import { analyser, sessionsApresHeure, type SessionAnalyse } from "@/lib/analyse";
import { decrireObjectif, enVigueur, type Objectif } from "@/lib/objectifs";
import { formaterDuree, partiesLocales } from "@/lib/temps";

const JOURS_COURTS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export default async function TableauDeBord() {
  const { supabase, profil } = await chargerProfil();
  const fuseau = profil.fuseau_horaire;
  const maintenant = new Date();
  const depuis = new Date(maintenant.getTime() - 35 * 24 * 3600 * 1000).toISOString();

  const [{ data: lignes }, { data: objectifsData }] = await Promise.all([
    supabase
      .from("sessions_jeu")
      .select("debut, fin, nom_jeu_brut, jeux(nom)")
      .gte("debut", depuis)
      .order("debut"),
    supabase.from("objectifs").select("id, type, valeur_minutes, date_debut, date_fin, actif"),
  ]);

  const sessions: SessionAnalyse[] = ((lignes ?? []) as unknown as {
    debut: string;
    fin: string;
    nom_jeu_brut: string | null;
    jeux: { nom: string } | null;
  }[]).map((s) => ({ debut: s.debut, fin: s.fin, nom: s.jeux?.nom ?? s.nom_jeu_brut ?? "Jeu inconnu" }));

  const a = analyser(sessions, fuseau, maintenant);

  const p = partiesLocales(maintenant, fuseau);
  const aujourdhui = `${p.annee}-${String(p.mois).padStart(2, "0")}-${String(p.jour).padStart(2, "0")}`;
  const objectifs = ((objectifsData ?? []) as Objectif[]).filter((o) => enVigueur(o, aujourdhui));
  const objectifHebdo = objectifs.find((o) => o.type === "max_par_semaine");
  const objectifHeure = objectifs.find((o) => o.type === "pas_apres_heure");
  const autres = objectifs.filter((o) => o !== objectifHebdo && o !== objectifHeure);

  const maxJour = Math.max(60, ...a.parJourCetteSemaine);
  const vide = sessions.length === 0;

  return (
    <Page pseudo={profil.pseudo} actif="/tableau-de-bord" titre={`Bonjour ${profil.pseudo}`}>
      {vide && (
        <div className="carte mb-6 flex flex-wrap items-center justify-between gap-3">
          <p>Ajoute tes premières sessions pour voir apparaître tes habitudes de jeu.</p>
          <Link href="/sessions/nouvelle" className="bouton">+ Ajouter une session</Link>
        </div>
      )}

      {/* Temps de la semaine vs objectif */}
      <section className="carte mb-6">
        <p className="text-sm text-doux">Temps de jeu cette semaine</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums">{formaterDuree(a.semaine)}</p>
        {objectifHebdo ? (
          <ProgressionObjectif minutes={a.semaine} limite={objectifHebdo.valeur_minutes} />
        ) : (
          <p className="mt-2 text-sm text-doux">
            Aucun objectif hebdomadaire.{" "}
            <Link href="/objectifs" className="text-marque underline">En créer un</Link>
          </p>
        )}

        {/* Une barre par jour, une seule couleur : la hauteur suffit à lire la quantité */}
        <figure className="mt-6">
          <figcaption className="sr-only">Temps de jeu par jour cette semaine</figcaption>
          <div className="flex h-32 items-end gap-2 border-b border-trait">
            {a.parJourCetteSemaine.map((m, i) => (
              <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
                <span className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-encre px-2 py-1 text-xs text-white opacity-0 transition group-hover:opacity-100">
                  {JOURS_COURTS[i]} : {formaterDuree(m)}
                </span>
                <div
                  className="w-full rounded-t-[4px] bg-marque transition group-hover:bg-marque-fonce"
                  style={{ height: m > 0 ? `max(${(m / maxJour) * 100}%, 3px)` : "0" }}
                  aria-label={`${JOURS_COURTS[i]} : ${formaterDuree(m)}`}
                  role="img"
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-2 text-center text-xs text-doux">
            {JOURS_COURTS.map((j, i) => (
              <span key={j} className={`flex-1 ${i === p.jourSemaine ? "font-semibold text-encre" : ""}`}>{j}</span>
            ))}
          </div>
        </figure>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="carte">
          <h2 className="mb-3 text-sm text-doux">Jeux les plus joués (30 jours)</h2>
          {a.topJeux.length === 0 ? (
            <p className="text-doux">—</p>
          ) : (
            <ol className="space-y-2">
              {a.topJeux.map((j, i) => (
                <li key={j.nom} className="flex items-baseline gap-2">
                  <span className="text-sm text-doux">{i + 1}.</span>
                  <span className="flex-1 truncate font-medium">{j.nom}</span>
                  <span className="text-sm tabular-nums text-doux">{formaterDuree(j.minutes)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="carte">
          <h2 className="mb-3 text-sm text-doux">Moment préféré pour jouer</h2>
          {a.trancheFavorite ? (
            <>
              <p className="text-lg font-semibold">{a.trancheFavorite.libelle}</p>
              <p className="text-sm text-doux">{formaterDuree(a.trancheFavorite.minutes)} sur 30 jours</p>
            </>
          ) : (
            <p className="text-doux">—</p>
          )}
        </section>

        <section className="carte">
          <h2 className="mb-3 text-sm text-doux">Jour à risque (4 semaines)</h2>
          {a.jourRisque ? (
            <>
              <p className="text-lg font-semibold capitalize">{a.jourRisque.nom}</p>
              <p className="text-sm text-doux">≈ {formaterDuree(a.jourRisque.moyenneMinutes)} en moyenne ce jour-là</p>
            </>
          ) : (
            <p className="text-doux">—</p>
          )}
        </section>
      </div>

      {(objectifHeure || autres.length > 0) && (
        <section className="carte mt-6 space-y-2">
          <h2 className="text-sm text-doux">Mes autres objectifs en cours</h2>
          {objectifHeure && (
            <p>
              <span className="font-medium">{decrireObjectif(objectifHeure)}</span>
              {" — "}
              {(() => {
                const n = sessionsApresHeure(sessions, fuseau, objectifHeure.valeur_minutes, maintenant);
                return n === 0 ? (
                  <span className="text-marque-fonce">✓ respecté cette semaine</span>
                ) : (
                  <span className="text-alerte">⚠ {n} session{n > 1 ? "s" : ""} trop tardive{n > 1 ? "s" : ""} cette semaine</span>
                );
              })()}
            </p>
          )}
          {autres.map((o) => (
            <p key={o.id} className="font-medium">{decrireObjectif(o)}</p>
          ))}
        </section>
      )}
    </Page>
  );
}

function ProgressionObjectif({ minutes, limite }: { minutes: number; limite: number }) {
  const ratio = minutes / limite;
  const depasse = ratio > 1;
  return (
    <div className="mt-3">
      <div
        className="h-2.5 overflow-hidden rounded-full bg-fond"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={limite}
        aria-valuenow={minutes}
        aria-label="Progression vers l'objectif hebdomadaire"
      >
        <div
          className={`h-full rounded-full ${depasse ? "bg-alerte" : "bg-marque"}`}
          style={{ width: `${Math.min(ratio, 1) * 100}%` }}
        />
      </div>
      <p className={`mt-2 text-sm ${depasse ? "text-alerte" : "text-doux"}`}>
        {depasse
          ? `⚠ Objectif dépassé de ${formaterDuree(minutes - limite)} (limite : ${formaterDuree(limite)})`
          : `Il te reste ${formaterDuree(limite - minutes)} sur ton objectif de ${formaterDuree(limite)}`}
      </p>
    </div>
  );
}
