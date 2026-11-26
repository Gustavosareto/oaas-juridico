"use server";

import { exigirUsuario } from "@/lib/auth";
import { LEIS, SIGLAS, type Artigo } from "@/lib/leis";
import { dentroDoLimite } from "@/lib/limite";

export type Resposta = { erro?: string; resposta?: string; artigos?: Artigo[] };
export type Historico = { pergunta: string; resposta: string }[];

// o OpenRouter tenta na ordem e pula o que estiver sobrecarregado (429); separe por vírgula em OPENROUTER_MODEL
const MODELOS = (process.env.OPENROUTER_MODEL || "nvidia/nemotron-3-ultra-550b-a55b:free,nvidia/nemotron-3.5-super-vl:free,openrouter/free").split(",").map((m) => m.trim());

const CATALOGO =[...LEIS.map((l) => `${l.sigla} (${l.nome})`), "ADCT (Ato das Disposições Constitucionais Transitórias)"].join(", ");

async function ia(sistema: string, usuario: string, historico: Historico = []) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      models: MODELOS,
      messages: [
        { role: "system", content: sistema },
        ...historico.flatMap((h) => [{ role: "user", content: h.pergunta }, { role: "assistant", content: h.resposta }]),
        { role: "user", content: usuario },
      ],
    }),
    signal: AbortSignal.timeout(40_000),
  });
  if (r.status === 429) throw new Error("A IA está sobrecarregada agora (limite do plano gratuito). Tente de novo em instantes.");
  if (!r.ok) throw new Error(`A IA respondeu com erro (${r.status}). Tente de novo.`);
  const j = await r.json();
  return String(j.choices?.[0]?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

/** Pergunta em linguagem comum → termos como aparecem na lei. Se a IA não devolver JSON, busca pela própria pergunta. */
async function termosDeBusca(pergunta: string, anteriores: string[]): Promise<{ leis: string[]; termos: string[] }> {
  const texto = await ia(
    `Você transforma perguntas de advogados em termos de busca para um banco de artigos de lei brasileiros. Leis disponíveis: ${CATALOGO}.
Use as palavras que o texto da lei usa (ex.: "escapamento" → "descarga livre", "silenciador"). Responda só com JSON, sem mais nada:
{"leis": ["siglas mais prováveis, ou [] se não souber"], "termos": ["até 8 palavras ou expressões curtas"]}
Se a pergunta atual depender das anteriores (ex.: "e qual a multa?"), use o assunto delas para montar os termos.`,
    // só as perguntas: respostas em prosa no histórico atrapalham a saída em JSON
    anteriores.length ? `Perguntas anteriores:\n${anteriores.map((p) => `- ${p}`).join("\n")}\n\nPergunta atual: ${pergunta}` : pergunta,
  );
  try {
    const j = JSON.parse(texto.match(/\{[\s\S]*\}/)?.[0] ?? "");
    const leis = (Array.isArray(j.leis) ? j.leis : []).map(String).filter((s: string) => SIGLAS.includes(s));
    const termos = (Array.isArray(j.termos) ? j.termos : []).map((t: unknown) => String(t).slice(0, 60)).slice(0, 8);
    if (termos.length) return { leis, termos };
  } catch {}
  return { leis: [], termos: [pergunta] };
}

export async function perguntar(pergunta: string, historico: Historico = []): Promise<Resposta> {
  const { supabase, usuario } = await exigirUsuario();
  pergunta = String(pergunta ?? "").trim();
  // vem do navegador: limita quantidade e tamanho para não estourar o contexto da IA
  const hist = (Array.isArray(historico) ? historico : []).slice(-4)
    .map((h) => ({ pergunta: String(h?.pergunta ?? "").slice(0, 500), resposta: String(h?.resposta ?? "").slice(0, 2000) }))
    .filter((h) => h.pergunta && h.resposta);
  if (pergunta.length < 5 || pergunta.length > 500) return { erro: "Escreva a pergunta com 5 a 500 caracteres." };
  if (!process.env.OPENROUTER_API_KEY) return { erro: "Falta configurar OPENROUTER_API_KEY no servidor." };
  if (!(await dentroDoLimite(supabase, `leis:${usuario.id}`))) return { erro: "Muitas perguntas seguidas. Tente de novo em uma hora." };

  try {
    const { leis, termos } = await termosDeBusca(pergunta, hist.map((h) => h.pergunta));
    // aspas e hífen têm significado na sintaxe do websearch_to_tsquery
    const consulta = termos.map((t) => t.replace(/["-]/g, " ")).join(" or ");
    const buscar = (p_leis: string[] | null) => supabase.rpc("buscar_artigos", { p_termos: consulta, p_leis });
    let { data, error } = await buscar(leis.length ? leis : null);
    if (!error && !data?.length && leis.length) ({ data, error } = await buscar(null)); // a IA pode ter errado a lei
    if (error) return { erro: "Não foi possível consultar a base de leis. Tente de novo." };
    const artigos = (data ?? []) as Artigo[];
    if (!artigos.length) return { resposta: "Não encontrei artigos sobre isso na base (Constituição e principais códigos federais). Tente reformular com outros termos.", artigos };

    const resposta = await ia(
      `Você é um assistente jurídico para advogados brasileiros. Responda em português, de forma direta, usando SOMENTE os artigos fornecidos.
Cite sempre a lei e o artigo (ex.: CTB, art. 230, XI). Se os artigos não respondem a pergunta, diga que não encontrou na base. Nunca invente artigo nem conteúdo. Texto simples, sem markdown.
A conversa anterior serve só para entender a pergunta atual; a resposta continua baseada apenas nos artigos fornecidos agora.`,
      `Pergunta: ${pergunta}\n\nArtigos:\n\n${artigos.map((a) => `[${a.lei}, ${a.artigo}]\n${a.texto.slice(0, 4000)}`).join("\n\n")}`,
      hist,
    );
    return { resposta: resposta || "A IA não devolveu resposta. Confira os artigos abaixo ou tente de novo.", artigos };
  } catch (e) {
    // só as mensagens lançadas em ia() vão para a tela; timeout e falha de rede viram a genérica
    return { erro: e instanceof Error && e.constructor === Error ? e.message : "A IA não respondeu a tempo ou está indisponível. Tente de novo." };
  }
}
