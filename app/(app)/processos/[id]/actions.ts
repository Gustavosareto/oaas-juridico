"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";

export async function atualizarProcesso(fd: FormData) {
  const { supabase } = await exigirUsuario();
  const id = String(fd.get("id") ?? "");
  const dados: Record<string, string | null> = {};
  if (fd.has("cliente_nome")) dados.cliente_nome = String(fd.get("cliente_nome")).trim().slice(0, 200) || null;
  if (fd.has("responsavel_id")) dados.responsavel_id = String(fd.get("responsavel_id")) || null; // FK composta garante que é do mesmo escritório
  const status = fd.get("status");
  if (status === "ativo" || status === "arquivado") dados.status = status;
  const { error } = await supabase.from("processos").update(dados).eq("id", id);
  revalidatePath(`/processos/${id}`);
  // arquivado tem toast próprio com "Desfazer" (MenuProcesso); os demais vão pelo toast global (AvisosUrl)
  if (!error && dados.status === "arquivado") redirect(`/processos/${id}?arquivado=1`);
  redirect(`/processos/${id}?${error
    ? `erro=${encodeURIComponent("Não foi possível salvar o processo. Confira a conexão e tente de novo.")}`
    : `ok=${encodeURIComponent(dados.status === "ativo" ? "O processo voltou a ser monitorado." : "Alterações salvas.")}`}`);
}

export async function excluirProcesso(fd: FormData) {
  const { supabase } = await exigirUsuario();
  const id = String(fd.get("id") ?? "");
  // sem linha retornada = RLS bloqueou ou já não existe; o delete não dá erro nesses casos
  const { data, error } = await supabase.from("processos").delete().eq("id", id).select("id");
  if (error || !data?.length) redirect(`/processos/${id}?erro=${encodeURIComponent("Não foi possível excluir o processo.")}`);
  revalidatePath("/processos");
  redirect(`/processos?ok=${encodeURIComponent("Processo excluído.")}`);
}
