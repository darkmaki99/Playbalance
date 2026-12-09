// Outils pour les dates et heures.
// La base stocke tout en heure universelle (UTC). On convertit vers le
// fuseau horaire du joueur (ex. « Europe/Paris ») pour l'afficher et le saisir.

type PartiesLocales = {
  annee: number;
  mois: number; // 1 à 12
  jour: number;
  heure: number;
  minute: number;
  jourSemaine: number; // 0 = lundi … 6 = dimanche
};

const JOURS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function partiesLocales(date: Date, fuseau: string): PartiesLocales {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: fuseau,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const valeur = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  return {
    annee: Number(valeur("year")),
    mois: Number(valeur("month")),
    jour: Number(valeur("day")),
    heure: Number(valeur("hour")),
    minute: Number(valeur("minute")),
    jourSemaine: JOURS_EN.indexOf(valeur("weekday")),
  };
}

// Décalage (en minutes) entre l'heure locale du fuseau et l'heure universelle
function decalageMinutes(date: Date, fuseau: string): number {
  const p = partiesLocales(date, fuseau);
  const commeUtc = Date.UTC(p.annee, p.mois - 1, p.jour, p.heure, p.minute);
  const arrondi = Math.floor(date.getTime() / 60000) * 60000;
  return Math.round((commeUtc - arrondi) / 60000);
}

// Heure locale (année, mois, jour, heure, minute) dans un fuseau → instant réel
export function localVersDate(
  annee: number,
  mois: number,
  jour: number,
  heure: number,
  minute: number,
  fuseau: string,
): Date {
  const devine = Date.UTC(annee, mois - 1, jour, heure, minute);
  let resultat = devine - decalageMinutes(new Date(devine), fuseau) * 60000;
  // 2e passage pour les changements d'heure été/hiver
  resultat = devine - decalageMinutes(new Date(resultat), fuseau) * 60000;
  return new Date(resultat);
}

// "2026-12-08T21:00" (champ du formulaire) → instant réel, ou null si invalide
export function champVersDate(valeur: string, fuseau: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(valeur);
  if (!m) return null;
  const [, a, mo, j, h, mi] = m.map(Number);
  return localVersDate(a, mo, j, h, mi, fuseau);
}

// Instant réel → "2026-12-08T21:00" pour pré-remplir un champ du formulaire
export function dateVersChamp(date: Date, fuseau: string): string {
  const p = partiesLocales(date, fuseau);
  const d = (n: number) => String(n).padStart(2, "0");
  return `${p.annee}-${d(p.mois)}-${d(p.jour)}T${d(p.heure)}:${d(p.minute)}`;
}

// Lundi 0 h 00 de la semaine en cours, dans le fuseau du joueur
export function debutSemaine(maintenant: Date, fuseau: string): Date {
  const p = partiesLocales(maintenant, fuseau);
  const lundi = new Date(Date.UTC(p.annee, p.mois - 1, p.jour - p.jourSemaine));
  return localVersDate(lundi.getUTCFullYear(), lundi.getUTCMonth() + 1, lundi.getUTCDate(), 0, 0, fuseau);
}

// 1er du mois 0 h 00, dans le fuseau du joueur
export function debutMois(maintenant: Date, fuseau: string): Date {
  const p = partiesLocales(maintenant, fuseau);
  return localVersDate(p.annee, p.mois, 1, 0, 0, fuseau);
}

export function formaterDateHeure(date: Date, fuseau: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: fuseau,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function dureeMinutes(debut: Date, fin: Date): number {
  return Math.round((fin.getTime() - debut.getTime()) / 60000);
}

// 95 → "1 h 35"
export function formaterDuree(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${String(m).padStart(2, "0")}`;
}

export const NOMS_JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

export function fuseauValide(fuseau: string): boolean {
  try {
    new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau });
    return true;
  } catch {
    return false;
  }
}
