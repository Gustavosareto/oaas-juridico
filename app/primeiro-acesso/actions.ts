"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { enviar, normalizarTelefone } from "@/lib/whatsapp";

const erro = (msg: string): never => redirect(`/primeiro-acesso?erro=${encodeURIComponent(msg)}`);

export async function concluirCadastro(fd: FormData) {
  const texto = (k: string) => String(fd.get(k) ?? "").trim();
  const whatsapp = normalizarTelefone(texto("whatsapp"));
  if (!whatsapp) erro("WhatsApp inválido. Use DDD + número, ex.: (11) 98765-4321.");
  if (!/^\d{1,7}$/.test(texto("oab_numero").replace(/\D/g, ""))) erro("Número da OAB inválido.");
  if (!/^[\dA-Za-z\s./-]{0,20}$/.test(texto("cnpj"))) erro("CNPJ inválido.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("concluir_cadastro", {
    p_escritorio: texto("escritorio"),
    p_cnpj: texto("cnpj"),
    p_nome: texto("nome"),
    p_oab_numero: texto("oab_numero").replace(/\D/g, ""),
    p_oab_uf: texto("oab_uf"),
    p_whatsapp: whatsapp,
  });
  if (error) {
    // P0001 = raise exception da função, escrita para o usuário; o resto (constraints, banco) não vai para a tela
    if (error.code !== "P0001") console.error("concluir_cadastro:", error);
    erro(error.code === "P0001" ? error.message : "Não foi possível concluir o cadastro. Confira os dados e tente de novo.");
  }
  await supabase.auth.refreshSession(); // novo JWT já com o perfil

  try {
    await enviar(whatsapp!, "Pronto! Os alertas dos seus processos vão chegar neste número.");
  } catch {
    // a confirmação não bloqueia o cadastro; o teste pode ser repetido em Configurações
  }
  redirect("/processos/novo");
}
