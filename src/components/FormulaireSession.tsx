"use client";
// Composant « client » : il tourne dans le navigateur pour pouvoir réagir
// immédiatement quand on change de plateforme (la liste des jeux se met à jour).

import { useState } from "react";
import type { Disponibilite, Jeu, Plateforme } from "@/lib/catalogue";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  plateformes: Plateforme[];
  jeux: Jeu[];
  disponibilites: Disponibilite[];
  valeurs?: {
    id?: string;
    plateforme_id?: string;
    jeu_id?: string;
    debut?: string; // "2026-12-08T21:00"
    heures?: number;
    minutes?: number;
  };
  libelleBouton: string;
};

export function FormulaireSession({ action, plateformes, jeux, disponibilites, valeurs = {}, libelleBouton }: Props) {
  const [plateformeId, setPlateformeId] = useState(valeurs.plateforme_id ?? "");
  const [jeuId, setJeuId] = useState(valeurs.jeu_id ?? "");

  // Seuls les jeux disponibles sur la plateforme choisie (tableau intermédiaire jeux_plateformes)
  const jeuxDisponibles = plateformeId
    ? jeux.filter((j) => disponibilites.some((d) => d.plateforme_id === plateformeId && d.jeu_id === j.id))
    : [];

  return (
    <form action={action} className="carte space-y-4">
      {valeurs.id && <input type="hidden" name="id" value={valeurs.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="plateforme" className="etiquette">Plateforme</label>
          <select
            id="plateforme"
            name="plateforme_id"
            required
            value={plateformeId}
            onChange={(e) => {
              setPlateformeId(e.target.value);
              setJeuId("");
            }}
            className="champ"
          >
            <option value="" disabled>Choisis une plateforme</option>
            {plateformes.map((p) => (
              <option key={p.id} value={p.id}>{p.nom}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="jeu" className="etiquette">Jeu</label>
          <select
            id="jeu"
            name="jeu_id"
            required
            disabled={!plateformeId}
            value={jeuId}
            onChange={(e) => setJeuId(e.target.value)}
            className="champ disabled:bg-fond disabled:text-doux"
          >
            <option value="" disabled>
              {plateformeId ? `Choisis un jeu (${jeuxDisponibles.length})` : "Choisis d'abord une plateforme"}
            </option>
            {jeuxDisponibles.map((j) => (
              <option key={j.id} value={j.id}>{j.nom}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <label htmlFor="debut" className="etiquette">Début</label>
          <input id="debut" name="debut" type="datetime-local" required defaultValue={valeurs.debut} className="champ" />
        </div>
        <div>
          <label htmlFor="heures" className="etiquette">Durée : heures</label>
          <input id="heures" name="heures" type="number" min={0} max={23} defaultValue={valeurs.heures ?? 1} className="champ" />
        </div>
        <div>
          <label htmlFor="minutes" className="etiquette">minutes</label>
          <input id="minutes" name="minutes" type="number" min={0} max={59} step={5} defaultValue={valeurs.minutes ?? 0} className="champ" />
        </div>
      </div>

      <button className="bouton">{libelleBouton}</button>
    </form>
  );
}
