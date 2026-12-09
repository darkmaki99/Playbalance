// Adresse appelée quand le joueur clique sur le lien de confirmation reçu par e-mail.
// Supabase ajoute un « code » à l'adresse ; on l'échange contre une session de connexion.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const url = request.nextUrl.clone();
  url.search = "";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      url.pathname = "/consentement";
      return NextResponse.redirect(url);
    }
  }

  url.pathname = "/connexion";
  url.searchParams.set("info", "lien-invalide");
  return NextResponse.redirect(url);
}
