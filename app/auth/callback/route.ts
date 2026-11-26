import { NextResponse, type NextRequest } from "next/server";
import { destinoSeguro } from "@/lib/destino";
import { createClient } from "@/lib/supabase/server";

// Destino do link mágico, da confirmação de e-mail e do convite.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const destino = destinoSeguro(searchParams.get("next"), origin);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const supabase = await createClient();
  // code: link aberto no mesmo navegador (PKCE). token_hash: templates de e-mail do README; funciona em outro aparelho e nos convites
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: (searchParams.get("type") ?? "email") as "email" })
      : { error: true };
  if (!error) return NextResponse.redirect(destino);
  return NextResponse.redirect(new URL(`/login?erro=${encodeURIComponent("Link inválido ou expirado. Peça um novo.")}`, origin));
}
