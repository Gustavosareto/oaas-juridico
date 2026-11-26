// Consulta e mapeamento da API pública do DataJud (CNJ). Sem imports de runtime: roda em Node e Deno.

export const LOTE_DATAJUD = 20; // números por requisição (query "terms")
export const INTERVALO_DATAJUD_MS = 600; // 100 req/min, abaixo do limite oficial de 120

export type MovimentoDatajud = {
  codigo?: number;
  nome?: string;
  dataHora?: string;
  complementosTabelados?: unknown[];
};

export type ProcessoDatajud = {
  numeroProcesso: string;
  classe?: { nome?: string };
  assuntos?: unknown[];
  orgaoJulgador?: { nome?: string };
  movimentos?: MovimentoDatajud[];
};

export type Movimentacao = {
  codigo: number | null;
  nome: string;
  data_hora: string;
  complemento: unknown[] | null;
  hash: string;
};

export type DadosProcesso = {
  classe: string | null;
  assunto: string | null;
  orgao_julgador: string | null;
  movimentacoes: Movimentacao[]; // em ordem cronológica
};

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Aceita ISO ("2025-03-12T11:20:00.000Z") e o formato compacto de alguns tribunais ("20250312112000"). */
export function parseDataDatajud(valor: string | undefined): string | null {
  if (!valor) return null;
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(valor);
  // o formato compacto vem sem fuso; os tribunais usam horário de Brasília
  const texto = m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}-03:00` : valor;
  const t = Date.parse(texto);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** Hash estável da movimentação: o mesmo andamento devolvido de novo (ou em outro grau) não é gravado duas vezes. */
export async function hashMovimento(codigo: number | null, dataHora: string, nome: string, complemento: unknown[] | null): Promise<string> {
  const comp = complemento ? complemento.map((c) => JSON.stringify(c)).sort() : null;
  const bytes = new TextEncoder().encode(JSON.stringify([codigo, dataHora, nome, comp]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function nomeAssunto(assuntos: unknown[] | undefined): string | null {
  // alguns tribunais devolvem assuntos aninhados em listas
  const lista = (assuntos ?? []).flat(2) as { nome?: string }[];
  return lista.find((a) => a?.nome)?.nome ?? null;
}

/** Junta os documentos de um mesmo número (um por grau) e remove movimentações repetidas. */
export async function mapearProcessos(docs: ProcessoDatajud[]): Promise<Map<string, DadosProcesso>> {
  const porNumero = new Map<string, DadosProcesso>();
  for (const doc of docs) {
    const atual = porNumero.get(doc.numeroProcesso) ?? { classe: null, assunto: null, orgao_julgador: null, movimentacoes: [] };
    atual.classe ??= doc.classe?.nome ?? null;
    atual.assunto ??= nomeAssunto(doc.assuntos);
    atual.orgao_julgador ??= doc.orgaoJulgador?.nome ?? null;
    for (const mov of doc.movimentos ?? []) {
      const data = parseDataDatajud(mov.dataHora);
      if (!data || !mov.nome) continue;
      const complemento = mov.complementosTabelados?.length ? mov.complementosTabelados : null;
      const codigo = mov.codigo ?? null;
      atual.movimentacoes.push({ codigo, nome: mov.nome, data_hora: data, complemento, hash: await hashMovimento(codigo, data, mov.nome, complemento) });
    }
    porNumero.set(doc.numeroProcesso, atual);
  }
  for (const dados of porNumero.values()) {
    const vistos = new Set<string>();
    dados.movimentacoes = dados.movimentacoes
      .filter((m) => !vistos.has(m.hash) && vistos.add(m.hash))
      .sort((a, b) => a.data_hora.localeCompare(b.data_hora));
  }
  return porNumero;
}

/** Busca até LOTE_DATAJUD números de um mesmo tribunal numa só requisição. */
export async function buscarProcessos(apiKey: string, tribunal: string, numeros: string[]): Promise<Map<string, DadosProcesso>> {
  const res = await fetch(`https://api-publica.datajud.cnj.jus.br/api_publica_${tribunal}/_search`, {
    method: "POST",
    headers: { Authorization: `APIKey ${apiKey}`, "Content-Type": "application/json" },
    // shortcut: supõe no máximo 5 documentos (graus) por número; confirmar o limite de página na Fase 0
    body: JSON.stringify({ size: numeros.length * 5, query: { terms: { numeroProcesso: numeros } } }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`DataJud (${tribunal}) respondeu ${res.status}`);
  const json = await res.json();
  return mapearProcessos((json?.hits?.hits ?? []).map((h: { _source: ProcessoDatajud }) => h._source));
}
