"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { dentroDoLimite } from "@/lib/limite";
import { enviar, mensagemAlerta } from "@/lib/whatsapp";

type AlertaCompleto = {
  id: string; status: string; tentativas: number;
  processo: { id: string; numero_cnj: string; tribunal: string; cliente_nome: string | null; responsavel: { whatsapp: string | null } | null; escritorio: { whatsapp_padrao: string | null } };
  mov: { nome: string; data_hora: string; resumo_ia: string | null };
};

// volta para /alertas mantendo o filtro de status da tela (input hidden "filtro"); filtro inválido a página ignora
const voltar = (fd: FormData, chave: "ok" | "erro", msg: string): never => {
  revalidatePath("/alertas");
  const filtro = String(fd.get("filtro") ?? "");
  redirect(`/alertas?${filtro ? `status=${encodeURIComponent(filtro)}&` : ""}${chave}=${encodeURIComponent(msg)}`);
};

export async function reenviarAlerta(fd: FormData) {
  const { supabase, usuario } = await exigirUsuario();
  if (!(await dentroDoLimite(supabase, `whatsapp:${usuario.escritorio_id}`))) return voltar(fd, "erro", "Muitos envios seguidos. Tente de novo em uma hora.");
  const { data: a } = await supabase.from("alertas")
    .select("id, status, tentativas, processo:processos(id, numero_cnj, tribunal, cliente_nome, responsavel:usuarios(whatsapp), escritorio:escritorios(whatsapp_padrao)), mov:movimentacoes(nome, data_hora, resumo_ia)")
    .eq("id", String(fd.get("id") ?? "")).maybeSingle().overrideTypes<AlertaCompleto>();
  if (!a || a.status === "enviado") return voltar(fd, "erro", "Alerta não encontrado ou já enviado.");

  // usa o número atual: o mais comum é a falha ter sido um número errado, já corrigido
  const destino = a.processo.responsavel?.whatsapp ?? a.processo.escritorio.whatsapp_padrao;
  const tentativas = a.tentativas + 1;
  let falha: string | null = null;
  try {
    if (!destino) throw new Error("Nenhum WhatsApp cadastrado para o responsável nem para o escritório");
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    await enviar(destino, mensagemAlerta({
      numero: a.processo.numero_cnj, cliente: a.processo.cliente_nome, tribunal: a.processo.tribunal,
      movimentacao: a.mov.nome, dataHora: a.mov.data_hora, resumo: a.mov.resumo_ia,
      link: site ? `${site}/processos/${a.processo.id}` : null,
    }));
    await supabase.from("alertas").update({ destino, status: "enviado", tentativas, erro: null, enviado_em: new Date().toISOString() }).eq("id", a.id);
  } catch (e) {
    falha = String(e).slice(0, 300);
    await supabase.from("alertas").update({ ...(destino && { destino }), status: "falhou", tentativas, erro: falha }).eq("id", a.id);
  }
  // fora do try: redirect() funciona lançando exceção
  voltar(fd, falha ? "erro" : "ok", falha ? `O reenvio falhou: ${falha}` : "Alerta reenviado.");
}
