import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Usuario = {
  id: string;
  escritorio_id: string;
  nome: string;
  email: string | null;
  oab_numero: string;
  oab_uf: string;
  papel: "admin" | "advogado";
  whatsapp: string | null;
};

/** Usuário logado e com cadastro concluído; senão redireciona. Deduplicado por requisição. */
export const exigirUsuario = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  // perfil vem do JWT (custom_access_token_hook); token antigo ou recém-cadastrado ainda não tem, aí vai ao banco
  const usuario = (data.claims.usuario as Usuario | undefined)
    ?? (await supabase.from("usuarios").select("*").eq("id", data.claims.sub).maybeSingle<Usuario>()).data;
  if (!usuario) redirect("/primeiro-acesso");
  return { supabase, usuario };
});

export type Checagem = { terminado_em: string | null; processos_checados: number; novas_movimentacoes: number; erros: number };

/** Última checagem do sync: layout e dashboard pedem no mesmo request, vai ao banco uma vez. */
export const ultimaChecagem = cache(async () => {
  const { supabase } = await exigirUsuario();
  return supabase.rpc("ultima_checagem").single<Checagem>();
});
