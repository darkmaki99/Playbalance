// Crée un « client Supabase » côté serveur : l'objet qui parle à ta base de données
// au nom du joueur connecté (grâce aux cookies de connexion).
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Appelé depuis une page (lecture seule) : le fichier proxy.ts
            // se charge déjà de rafraîchir les cookies.
          }
        },
      },
    },
  );
}
