import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Lança o primeiro erro das consultas: falha no banco não pode aparecer como lista vazia. */
export function semErro(...resultados: { error: { message: string } | null }[]) {
  const e = resultados.find((r) => r.error)?.error;
  if (e) throw new Error(`Falha ao consultar o banco: ${e.message}`);
}

// o app não usa Supabase no navegador: a sessão fica fora do alcance de JavaScript (XSS) e só trafega em HTTPS
export const OPCOES_COOKIE = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" } as const;

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions: OPCOES_COOKIE,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(lista) {
        try {
          lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // chamado de um Server Component: o middleware renova a sessão
        }
      },
    },
  });
}
