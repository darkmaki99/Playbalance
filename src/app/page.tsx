import { redirect } from "next/navigation";

// La page d'accueil envoie directement vers le tableau de bord
// (le proxy redirige vers /connexion si personne n'est connecté).
export default function Accueil() {
  redirect("/tableau-de-bord");
}
