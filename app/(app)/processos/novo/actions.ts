"use server";

import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/auth";
import { validarCNJ } from "@/lib/cnj";
import { dentroDoLimite } from "@/lib/limite";
import { buscarProcessos, esperar, INTERVALO_DATAJUD_MS, LOTE_DATAJUD, type DadosProcesso } from "@/lib/datajud";

// shortcut: carga inicial síncrona dentro da server action; acima de ~200 números, mover para fila/Edge Function
const LIMITE_POR_ENVIO = 200;

export type Resultado = { erro?: string; adicionados: number; jaExistiam: number; semDados: number };

export async function adicionarProcessos(itens: { numero: string; cliente: string | null }[]): Promise<Resultado> {
  const { supabase, usuario } = await exigirUsuario();
  const vazio = { adicionados: 0, jaExistiam: 0, semDados: 0 };
  if (!Array.isArray(itens) || itens.length === 0) return { ...vazio, erro: "Nenhum número válido para adicionar." };
  if (itens.length > LIMITE_POR_ENVIO) return { ...vazio, erro: `Envie até ${LIMITE_POR_ENVIO} números por vez.` };
  // cada envio consome a cota do DataJud, que é compartilhada por todos os escritórios
  if (!(await dentroDoLimite(supabase, `processos:${usuario.id}`))) return { ...vazio, erro: "Muitos envios seguidos. Tente de novo em uma hora." };

  // valida de novo no servidor: o que vem do navegador não é confiável
  const validos = new Map<string, { numero: string; tribunal: string; cliente: string | null }>();
  for (const i of itens) {
    const r = validarCNJ(String(i?.numero ?? ""));
    const cliente = typeof i?.cliente === "string" && i.cliente.trim() ? i.cliente.trim().slice(0, 200) : null;
    if (r.ok) validos.set(r.numero, { numero: r.numero, tribunal: r.tribunal, cliente });
  }
  if (!validos.size) return { ...vazio, erro: "Nenhum número válido para adicionar." };

  const { data: inseridos, error } = await supabase.from("processos")
    .upsert([...validos.values()].map((v) => ({
      escritorio_id: usuario.escritorio_id, numero_cnj: v.numero, tribunal: v.tribunal, cliente_nome: v.cliente, responsavel_id: usuario.id,
    })), { onConflict: "escritorio_id,numero_cnj", ignoreDuplicates: true })
    .select("id, numero_cnj, tribunal");
  if (error) return { ...vazio, erro: "Não foi possível salvar os processos. Tente de novo." };

  // Carga inicial: grava o histórico completo sem gerar alertas.
  // Se o DataJud falhar aqui, ultima_checagem fica nula e a checagem diária faz a carga (também sem alertas).
  let semDados = 0;
  const porTribunal = new Map<string, typeof inseridos>();
  for (const p of inseridos) porTribunal.set(p.tribunal, [...(porTribunal.get(p.tribunal) ?? []), p]);

  for (const [tribunal, lista] of porTribunal) {
    for (let i = 0; i < lista.length; i += LOTE_DATAJUD) {
      const lote = lista.slice(i, i + LOTE_DATAJUD);
      let dados: Map<string, DadosProcesso>;
      try {
        dados = await buscarProcessos(process.env.DATAJUD_API_KEY!, tribunal, lote.map((p) => p.numero_cnj));
      } catch (e) {
        console.error("carga inicial: DataJud falhou", tribunal, e);
        semDados += lote.length;
        continue;
      } finally {
        await esperar(INTERVALO_DATAJUD_MS);
      }
      for (const p of lote) {
        const d = dados.get(p.numero_cnj);
        if (!d) { semDados++; continue; }
        if (d.movimentacoes.length) {
          const { error: e1 } = await supabase.from("movimentacoes").upsert(
            d.movimentacoes.map((m) => ({ ...m, escritorio_id: usuario.escritorio_id, processo_id: p.id, carga_inicial: true })),
            { onConflict: "processo_id,hash", ignoreDuplicates: true },
          );
          if (e1) { console.error("carga inicial: movimentações", p.id, e1); continue; }
        }
        await supabase.from("processos").update({
          classe: d.classe, assunto: d.assunto, orgao_julgador: d.orgao_julgador,
          ultima_checagem: new Date().toISOString(), ultima_movimentacao_em: d.movimentacoes.at(-1)?.data_hora ?? null,
        }).eq("id", p.id);
      }
    }
  }

  revalidatePath("/processos");
  revalidatePath("/dashboard");
  return { adicionados: inseridos.length, jaExistiam: validos.size - inseridos.length, semDados };
}
