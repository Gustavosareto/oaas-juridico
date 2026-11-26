// Checagem diária: DataJud → movimentações novas → resumo com Claude → alerta no WhatsApp.
// Chamada pelo pg_cron (ver migration). Única parte do sistema que usa a service role.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";
import { buscarProcessos, esperar, INTERVALO_DATAJUD_MS, LOTE_DATAJUD, type DadosProcesso, type Movimentacao } from "../_shared/datajud.ts";
import { enviarWhatsApp, mensagemAlerta, type ZApi } from "../_shared/whatsapp.ts";

// shortcut: orçamentos fixos abaixo do limite de 150 s da Edge Function; o que sobrar fica para a próxima rodada do cron (10 min)
const ORCAMENTO_DATAJUD_MS = 90_000;
const ORCAMENTO_TOTAL_MS = 130_000;
const MAX_TENTATIVAS = 3;

const SISTEMA = `Você explica andamentos de processos judiciais brasileiros a advogados.
Receberá a classe do processo e uma movimentação da Tabela Processual Unificada do CNJ (nome, código e complementos).
Responda em português, em no máximo duas frases curtas e em linguagem simples: o que a movimentação significa e, se for o caso, qual costuma ser o próximo passo.
Não invente prazos, valores, datas, nomes ou conteúdo de decisões: os dados não trazem o texto dos atos. Responda só com o resumo.`;

function env(nome: string): string {
  const v = Deno.env.get(nome);
  if (!v) throw new Error(`${nome} não configurada`);
  return v;
}

async function resumir(anthropic: Anthropic, classe: string | null, m: Movimentacao): Promise<string | null> {
  try {
    const r = await anthropic.beta.messages.create({
      model: "claude-sonnet-5-5",
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SISTEMA,
      messages: [{ role: "user", content: JSON.stringify({ classe, movimentacao: m.nome, codigo_tpu: m.codigo, complementos: m.complemento }) }],
    });
    if (r.stop_reason === "refusal") return null;
    const texto = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
    return texto || null;
  } catch (e) {
    // o resumo é opcional: sem ele o alerta sai só com o nome da movimentação
    console.error("resumo com Claude falhou", e);
    return null;
  }
}

type Processo = {
  id: string; escritorio_id: string; numero_cnj: string; tribunal: string;
  classe: string | null; assunto: string | null; orgao_julgador: string | null; cliente_nome: string | null; ultima_checagem: string | null;
  responsavel: { whatsapp: string | null } | null; escritorio: { whatsapp_padrao: string | null } | null;
};
type Pendente = {
  id: string; destino: string; tentativas: number;
  processo: { id: string; numero_cnj: string; tribunal: string; cliente_nome: string | null };
  mov: { nome: string; data_hora: string; resumo_ia: string | null };
};

async function processar(db: SupabaseClient, anthropic: Anthropic | null, p: Processo, dados: DadosProcesso | undefined): Promise<number> {
  const agora = new Date().toISOString();
  if (!dados) {
    // ainda não indexado no DataJud (atraso comum em processos novos)
    await db.from("processos").update({ ultima_checagem: agora }).eq("id", p.id);
    return 0;
  }

  const { data: existentes, error } = await db.from("movimentacoes").select("hash").eq("processo_id", p.id);
  if (error) throw error;
  const vistos = new Set(existentes.map((m: { hash: string }) => m.hash));
  // processo cuja carga inicial falhou no cadastro: importa o histórico sem alertar
  const carga = vistos.size === 0 && !p.ultima_checagem;
  const novas = dados.movimentacoes.filter((m) => !vistos.has(m.hash));
  const destino: string | null = p.responsavel?.whatsapp ?? p.escritorio?.whatsapp_padrao ?? null;

  for (const m of novas) {
    const resumo = carga || !anthropic ? null : await resumir(anthropic, p.classe ?? dados.classe, m);
    const { data: mov, error: e1 } = await db.from("movimentacoes")
      .upsert({
        escritorio_id: p.escritorio_id, processo_id: p.id, codigo: m.codigo, nome: m.nome, data_hora: m.data_hora,
        complemento: m.complemento, hash: m.hash, resumo_ia: resumo, carga_inicial: carga,
      }, { onConflict: "processo_id,hash", ignoreDuplicates: true })
      .select("id").maybeSingle();
    if (e1) throw e1;
    if (!mov || carga || !destino) continue;
    const { error: e2 } = await db.from("alertas").insert({ escritorio_id: p.escritorio_id, processo_id: p.id, movimentacao_id: mov.id, destino });
    if (e2) throw e2;
  }

  const ultima = dados.movimentacoes.at(-1)?.data_hora ?? null;
  const { error: e3 } = await db.from("processos").update({
    classe: p.classe ?? dados.classe, assunto: p.assunto ?? dados.assunto, orgao_julgador: dados.orgao_julgador ?? p.orgao_julgador,
    ultima_checagem: agora, ultima_movimentacao_em: ultima,
  }).eq("id", p.id);
  if (e3) throw e3;
  return carga ? 0 : novas.length;
}

async function enviarPendentes(db: SupabaseClient, zapi: ZApi, appUrl: string | null, prazo: number): Promise<void> {
  const { data: pendentes, error } = await db.from("alertas")
    .select("id, destino, tentativas, processo:processos(id, numero_cnj, tribunal, cliente_nome), mov:movimentacoes(nome, data_hora, resumo_ia)")
    .eq("status", "pendente").lt("tentativas", MAX_TENTATIVAS)
    .order("criado_em").limit(500);
  if (error) throw error;

  for (const a of pendentes as unknown as Pendente[]) {
    if (Date.now() > prazo) break;
    const tentativas = a.tentativas + 1;
    try {
      await enviarWhatsApp(zapi, a.destino, mensagemAlerta({
        numero: a.processo.numero_cnj, cliente: a.processo.cliente_nome, tribunal: a.processo.tribunal,
        movimentacao: a.mov.nome, dataHora: a.mov.data_hora, resumo: a.mov.resumo_ia,
        link: appUrl ? `${appUrl}/processos/${a.processo.id}` : null,
      }));
      await db.from("alertas").update({ status: "enviado", tentativas, erro: null, enviado_em: new Date().toISOString() }).eq("id", a.id);
    } catch (e) {
      await db.from("alertas").update({
        status: tentativas >= MAX_TENTATIVAS ? "falhou" : "pendente", tentativas, erro: String(e).slice(0, 300),
      }).eq("id", a.id);
    }
  }
}

Deno.serve(async (req) => {
  const segredo = Deno.env.get("CRON_SECRET");
  if (!segredo || req.headers.get("x-cron-secret") !== segredo) return new Response("forbidden", { status: 403 });

  const inicio = Date.now();
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  // sem chave da Anthropic: alerta sem resumo; sem Z-API: alertas ficam pendentes até ela ser configurada
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");
  const anthropic = anthropicKey ? new Anthropic({ apiKey: anthropicKey }) : null;
  const [instancia, token, clientToken] = ["ZAPI_INSTANCIA", "ZAPI_TOKEN", "ZAPI_CLIENT_TOKEN"].map((n) => Deno.env.get(n));
  const zapi: ZApi | null = instancia && token && clientToken ? { instancia, token, clientToken } : null;
  const datajudKey = env("DATAJUD_API_KEY");
  const appUrl = Deno.env.get("APP_URL") ?? null;

  const { data: exec } = await db.from("sync_execucoes").insert({}).select("id").single();
  const erros: { processo_id?: string; tribunal?: string; erro: string }[] = [];
  let checados = 0;
  let novas = 0;

  try {
    const corte = new Date(inicio - 20 * 3600_000).toISOString();
    const { data: processos, error } = await db.from("processos")
      .select("id, escritorio_id, numero_cnj, tribunal, classe, assunto, orgao_julgador, cliente_nome, ultima_checagem, responsavel:usuarios(whatsapp), escritorio:escritorios(whatsapp_padrao)")
      .eq("status", "ativo").or(`ultima_checagem.is.null,ultima_checagem.lt.${corte}`)
      .order("ultima_checagem", { ascending: true, nullsFirst: true }).limit(2000);
    if (error) throw error;

    const porTribunal = new Map<string, Processo[]>();
    for (const p of processos as unknown as Processo[]) porTribunal.set(p.tribunal, [...(porTribunal.get(p.tribunal) ?? []), p]);

    lotes: for (const [tribunal, lista] of porTribunal) {
      for (let i = 0; i < lista.length; i += LOTE_DATAJUD) {
        if (Date.now() - inicio > ORCAMENTO_DATAJUD_MS) break lotes;
        const lote = lista.slice(i, i + LOTE_DATAJUD);
        let resultado: Map<string, DadosProcesso>;
        try {
          resultado = await buscarProcessos(datajudKey, tribunal, lote.map((p) => p.numero_cnj));
        } catch (e) {
          erros.push({ tribunal, erro: String(e) });
          continue;
        } finally {
          await esperar(INTERVALO_DATAJUD_MS);
        }
        for (const p of lote) {
          try {
            novas += await processar(db, anthropic, p, resultado.get(p.numero_cnj));
            checados++;
          } catch (e) {
            erros.push({ processo_id: p.id, erro: String(e) });
          }
        }
      }
    }

    if (zapi) await enviarPendentes(db, zapi, appUrl, inicio + ORCAMENTO_TOTAL_MS);
  } catch (e) {
    erros.push({ erro: String(e) });
  } finally {
    await db.from("sync_execucoes").update({
      terminado_em: new Date().toISOString(), processos_checados: checados, novas_movimentacoes: novas, erros,
    }).eq("id", exec?.id);
  }

  return Response.json({ checados, novas, erros: erros.length });
});
