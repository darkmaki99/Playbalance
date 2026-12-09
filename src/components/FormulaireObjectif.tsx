"use client";
// Le champ à remplir change selon le type d'objectif choisi.

import { useState } from "react";
import { LIBELLES_TYPE, type TypeObjectif } from "@/lib/objectifs";

export function FormulaireObjectif({
  action,
  aujourdhui,
}: {
  action: (formData: FormData) => void | Promise<void>;
  aujourdhui: string;
}) {
  const [type, setType] = useState<TypeObjectif>("max_par_semaine");

  return (
    <form action={action} className="carte space-y-4">
      <h2 className="font-semibold">Nouvel objectif</h2>
      <div>
        <label htmlFor="type" className="etiquette">Type</label>
        <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value as TypeObjectif)} className="champ">
          {(Object.keys(LIBELLES_TYPE) as TypeObjectif[]).map((t) => (
            <option key={t} value={t}>{LIBELLES_TYPE[t]}</option>
          ))}
        </select>
      </div>

      {type === "max_par_semaine" && (
        <div>
          <label htmlFor="heures_semaine" className="etiquette">Heures maximum par semaine</label>
          <input id="heures_semaine" name="heures_semaine" type="number" min={0.5} max={168} step={0.5} defaultValue={5} required className="champ" />
        </div>
      )}
      {type === "pas_apres_heure" && (
        <div>
          <label htmlFor="heure_limite" className="etiquette">Heure limite</label>
          <input id="heure_limite" name="heure_limite" type="time" defaultValue="23:00" required className="champ" />
        </div>
      )}
      {type === "pause_toutes_les" && (
        <div>
          <label htmlFor="minutes_pause" className="etiquette">Une pause toutes les… (minutes)</label>
          <input id="minutes_pause" name="minutes_pause" type="number" min={10} max={600} step={5} defaultValue={60} required className="champ" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="date_debut" className="etiquette">À partir du</label>
          <input id="date_debut" name="date_debut" type="date" defaultValue={aujourdhui} required className="champ" />
        </div>
        <div>
          <label htmlFor="date_fin" className="etiquette">Jusqu&apos;au (facultatif)</label>
          <input id="date_fin" name="date_fin" type="date" className="champ" />
        </div>
      </div>
      <button className="bouton">Créer l&apos;objectif</button>
    </form>
  );
}
