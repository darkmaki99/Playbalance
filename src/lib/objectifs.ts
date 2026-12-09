export type TypeObjectif = "max_par_semaine" | "pas_apres_heure" | "pause_toutes_les";

export type Objectif = {
  id: string;
  type: TypeObjectif;
  valeur_minutes: number;
  date_debut: string;
  date_fin: string | null;
  actif: boolean;
};

export const LIBELLES_TYPE: Record<TypeObjectif, string> = {
  max_par_semaine: "Temps maximum par semaine",
  pas_apres_heure: "Ne pas jouer après une heure",
  pause_toutes_les: "Faire une pause régulièrement",
};

function heureDepuisMinutes(m: number) {
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

// Phrase lisible : « 5 h maximum par semaine », « Pas de jeu après 23 h 00 »…
export function decrireObjectif(o: Pick<Objectif, "type" | "valeur_minutes">): string {
  switch (o.type) {
    case "max_par_semaine": {
      const h = Math.floor(o.valeur_minutes / 60);
      const m = o.valeur_minutes % 60;
      return `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""} maximum par semaine`;
    }
    case "pas_apres_heure":
      return `Pas de jeu après ${heureDepuisMinutes(o.valeur_minutes)}`;
    case "pause_toutes_les":
      return `Une pause toutes les ${o.valeur_minutes} minutes`;
  }
}

// Un objectif s'applique aujourd'hui s'il est actif et que la date est dans sa période
export function enVigueur(o: Objectif, aujourdhui: string): boolean {
  return o.actif && o.date_debut <= aujourdhui && (o.date_fin === null || o.date_fin >= aujourdhui);
}
