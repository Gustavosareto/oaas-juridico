"use server";

import { createClient as clienteAnonimo } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { dentroDoLimite } from "@/lib/limite";
import { enviar, normalizarTelefone } from "@/lib/whatsapp";

const voltar = (chave: "ok" | "erro", msg: string): never => {
  revalidatePath("/configuracoes");
  redirect(`/configuracoes?${chave}=${encodeURIComponent(msg)}`);
};
const texto = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function salvarEscritorio(fd: FormData) {
  const { supabase, usuario } = await exigirUsuario();
  if (usuario.papel !== "admin") voltar("erro", "Só administradores alteram o escritório.");
  const bruto = texto(fd, "whatsapp_padrao");
  const whatsapp = bruto ? normalizarTelefone(bruto) : null;
  if (bruto && !whatsapp) voltar("erro", "WhatsApp do escritório inválido.");
  if (!texto(fd, "nome") || texto(fd, "nome").length > 200) voltar("erro", "Informe o nome do escritório (até 200 caracteres).");
  if (!/^[\dA-Za-z\s./-]{0,20}$/.test(texto(fd, "cnpj"))) voltar("erro", "CNPJ inválido.");
  const { error } = await supabase.from("escritorios")
    .update({ nome: texto(fd, "nome"), cnpj: texto(fd, "cnpj") || null, whatsapp_padrao: whatsapp })
    .eq("id", usuario.escritorio_id);
  if (error) voltar("erro", "Não foi possível salvar.");
  voltar("ok", "Escritório atualizado.");
}

export async function salvarMeusDados(fd: FormData) {
  const { supabase, usuario } = await exigirUsuario();
  const whatsapp = normalizarTelefone(texto(fd, "whatsapp"));
  if (!whatsapp) voltar("erro", "Seu WhatsApp é inválido.");
  const nome = texto(fd, "nome");
  const oab = texto(fd, "oab_numero").replace(/\D/g, "");
  const uf = texto(fd, "oab_uf").toUpperCase();
  if (!nome || nome.length > 200) voltar("erro", "Informe seu nome (até 200 caracteres).");
  if (!/^\d{1,7}$/.test(oab) || !/^[A-Z]{2}$/.test(uf)) voltar("erro", "Número ou UF da OAB inválido.");
  const { error } = await supabase.from("usuarios").update({ nome, oab_numero: oab, oab_uf: uf, whatsapp }).eq("id", usuario.id);
  if (error) voltar("erro", "Não foi possível salvar seus dados.");
  await supabase.auth.refreshSession(); // novo JWT com o perfil atualizado
  voltar("ok", "Seus dados foram atualizados.");
}

export async function testarWhatsApp(fd: FormData) {
  const { supabase, usuario } = await exigirUsuario();
  const numero = normalizarTelefone(texto(fd, "numero"));
  const { data: esc } = await supabase.from("escritorios").select("whatsapp_padrao").eq("id", usuario.escritorio_id).maybeSingle();
  // só números já cadastrados: senão a conta Z-API vira disparador de mensagens para qualquer telefone
  if (!numero || (numero !== usuario.whatsapp && numero !== esc?.whatsapp_padrao)) voltar("erro", "Cadastre um número antes de testar.");
  if (!(await dentroDoLimite(supabase, `whatsapp:${usuario.escritorio_id}`))) voltar("erro", "Muitos envios seguidos. Tente de novo em uma hora.");
  try {
    await enviar(numero!, "Teste do Andamento: os alertas de movimentação chegarão neste número.");
  } catch (e) {
    console.error("teste de WhatsApp:", e);
    voltar("erro", "O envio falhou. Confira o número e tente de novo em instantes.");
  }
  voltar("ok", "Mensagem de teste enviada.");
}

export async function convidar(fd: FormData) {
  const { supabase, usuario } = await exigirUsuario();
  if (usuario.papel !== "admin") voltar("erro", "Só administradores convidam.");
  const email = texto(fd, "email").toLowerCase();
  const papel = fd.get("papel") === "admin" ? "admin" : "advogado";
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) voltar("erro", "E-mail inválido.");
  if (!(await dentroDoLimite(supabase, `convite:${usuario.escritorio_id}`))) voltar("erro", "Muitos convites seguidos. Tente de novo em uma hora.");

  const { error } = await supabase.from("convites").upsert({ escritorio_id: usuario.escritorio_id, email, papel }, { onConflict: "escritorio_id,email" });
  if (error) voltar("erro", "Não foi possível registrar o convite.");

  // Link de acesso enviado pelo Supabase Auth; no primeiro acesso a pessoa entra neste escritório (concluir_cadastro)
  const anon = clienteAnonimo(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const origem = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const { error: e2 } = await anon.auth.signInWithOtp({ email, options: { emailRedirectTo: `${origem}/auth/callback?next=/primeiro-acesso` } });
  if (e2) {
    console.error("convite: falha no envio do e-mail", e2.code, e2.message);
    voltar("erro", `Convite salvo, mas o e-mail para ${email} não foi enviado. Verifique o envio de e-mails (SMTP) do projeto e convide de novo; o convite não será duplicado.`);
  }
  voltar("ok", `Convite enviado para ${email}.`);
}

export async function removerMembro(fd: FormData) {
  const { supabase, usuario } = await exigirUsuario();
  if (usuario.papel !== "admin") voltar("erro", "Só administradores removem membros.");
  const id = texto(fd, "id");
  const tipo = texto(fd, "tipo");
  const { error } = tipo === "convite"
    ? await supabase.from("convites").delete().eq("id", id)
    : await supabase.from("usuarios").delete().eq("id", id);
  if (error) voltar("erro", "Não foi possível remover.");
  voltar("ok", tipo === "convite" ? "Convite cancelado." : "Membro removido.");
}
