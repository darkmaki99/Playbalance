// Calculs du tableau de bord, faits à la volée à partir des sessions.
// Rien n'est stocké : les chiffres sont toujours à jour.

import { debutSemaine, dureeMinutes, NOMS_JOURS, partiesLocales } from "./temps";

export type SessionAnalyse = { debut: string; fin: string; nom: string };

export const TRANCHES = [
  { cle: "matin", libelle: "le matin (6 h – 12 h)", de: 6, a: 12 },
  { cle: "apres-midi", libelle: "l'après-midi (12 h – 18 h)", de: 12, a: 18 },
  { cle: "soir", libelle: "le soir (18 h – 23 h)", de: 18, a: 23 },
  { cle: "nuit", libelle: "la nuit (23 h – 6 h)", de: 23, a: 6 },
] as const;

function tranche(heure: number) {
  return TRANCHES.find((t) => (t.de < t.a ? heure >= t.de && heure < t.a : heure >= t.de || heure < t.a))!;
}

export function analyser(sessions: SessionAnalyse[], fuseau: string, maintenant = new Date()) {
  const lundi = debutSemaine(maintenant, fuseau).getTime();
  const il_y_a_30_jours = maintenant.getTime() - 30 * 24 * 3600 * 1000;
  const il_y_a_28_jours = maintenant.getTime() - 28 * 24 * 3600 * 1000;

  let semaine = 0;
  const parJeu = new Map<string, number>();
  const parTranche = new Map<string, number>();
  const parJourSemaine = Array(7).fill(0) as number[];
  const parJourCetteSemaine = Array(7).fill(0) as number[];

  for (const s of sessions) {
    const debut = new Date(s.debut);
    const minutes = dureeMinutes(debut, new Date(s.fin));
    const t = debut.getTime();
    const local = partiesLocales(debut, fuseau);

    if (t >= lundi) {
      semaine += minutes;
      parJourCetteSemaine[local.jourSemaine] += minutes;
    }
    if (t >= il_y_a_30_jours) {
      parJeu.set(s.nom, (parJeu.get(s.nom) ?? 0) + minutes);
      const cle = tranche(local.heure).cle;
      parTranche.set(cle, (parTranche.get(cle) ?? 0) + minutes);
    }
    // Jour à risque : jour de la semaine le plus chargé sur les 28 derniers jours
    if (t >= il_y_a_28_jours) parJourSemaine[local.jourSemaine] += minutes;
  }

  const topJeux = [...parJeu.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([nom, minutes]) => ({ nom, minutes }));

  const trancheFavorite = [...parTranche.entries()].sort((a, b) => b[1] - a[1])[0];

  const maxJour = Math.max(...parJourSemaine);
  const jourRisque =
    maxJour > 0
      ? { nom: NOMS_JOURS[parJourSemaine.indexOf(maxJour)], moyenneMinutes: Math.round(maxJour / 4) }
      : null;

  return {
    semaine,
    parJourCetteSemaine,
    topJeux,
    trancheFavorite: trancheFavorite
      ? { libelle: TRANCHES.find((t) => t.cle === trancheFavorite[0])!.libelle, minutes: trancheFavorite[1] }
      : null,
    jourRisque,
  };
}

// Nombre de sessions de la semaine qui se terminent après l'heure limite (en minutes depuis minuit)
export function sessionsApresHeure(sessions: SessionAnalyse[], fuseau: string, limiteMinutes: number, maintenant = new Date()) {
  const lundi = debutSemaine(maintenant, fuseau).getTime();
  return sessions.filter((s) => {
    const debut = new Date(s.debut);
    if (debut.getTime() < lundi) return false;
    const fin = partiesLocales(new Date(s.fin), fuseau);
    const finMinutes = fin.heure * 60 + fin.minute;
    const deb = partiesLocales(debut, fuseau);
    const passeMinuit = fin.jour !== deb.jour;
    // Après la limite le jour même, ou la session déborde au-delà de minuit (jusqu'à 6 h)
    return finMinutes > limiteMinutes || (passeMinuit && finMinutes < 6 * 60) || deb.heure < 6;
  }).length;
}
