import Link from "next/link";
import { seDeconnecter } from "@/app/connexion/actions";

const LIENS = [
  { href: "/tableau-de-bord", label: "Tableau de bord" },
  { href: "/sessions", label: "Sessions" },
  { href: "/objectifs", label: "Objectifs" },
  { href: "/profil", label: "Profil" },
];

export function Navigation({ pseudo, actif }: { pseudo: string; actif: string }) {
  return (
    <header className="border-b border-trait bg-carte">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/tableau-de-bord" className="text-lg font-semibold text-marque">
          PlayBalance
        </Link>
        <nav className="flex flex-wrap gap-1 text-sm">
          {LIENS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-3 py-1.5 ${
                actif === l.href ? "bg-marque-clair font-medium text-marque-fonce" : "text-doux hover:text-encre"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="text-doux">
            Connecté : <strong className="text-encre">{pseudo}</strong>
          </span>
          <form action={seDeconnecter}>
            <button className="text-doux underline hover:text-encre">Déconnexion</button>
          </form>
        </div>
      </div>
    </header>
  );
}

export function Page({
  pseudo,
  actif,
  titre,
  children,
}: {
  pseudo: string;
  actif: string;
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Navigation pseudo={pseudo} actif={actif} />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-semibold">{titre}</h1>
        {children}
      </main>
    </>
  );
}

// Bandeau de message (succès, avertissement ou erreur) lu depuis l'adresse de la page
export function Bandeau({ type, children }: { type: "ok" | "alerte" | "erreur"; children: React.ReactNode }) {
  const styles = {
    ok: "border-marque/30 bg-marque-clair text-marque-fonce",
    alerte: "border-alerte/30 bg-alerte-clair text-alerte",
    erreur: "border-danger/30 bg-red-50 text-danger",
  }[type];
  return (
    <div role={type === "ok" ? "status" : "alert"} className={`mb-5 rounded-lg border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}
