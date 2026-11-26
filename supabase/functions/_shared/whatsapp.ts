// Envio pelo Z-API (MVP). Sem imports de runtime além de cnj.ts: roda em Node e Deno.
import { formatarCNJ } from "./cnj.ts";

export type ZApi = { instancia: string; token: string; clientToken: string };

/** Devolve 55 + DDD + número, ou null se não for um celular/fixo brasileiro plausível. */
export function normalizarTelefone(entrada: string): string | null {
  let d = entrada.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return /^55\d{10,11}$/.test(d) ? d : null;
}

export function formatarTelefone(t: string | null): string {
  if (!t) return "—";
  const d = t.replace(/^55/, "");
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

export async function enviarWhatsApp(cfg: ZApi, telefone: string, mensagem: string): Promise<void> {
  const res = await fetch(`https://api.z-api.io/instances/${cfg.instancia}/token/${cfg.token}/send-text`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Client-Token": cfg.clientToken },
    body: JSON.stringify({ phone: telefone, message: mensagem }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    // o corpo fica só no log: o erro vai para alertas.erro, que aparece na tela do cliente
    console.error("Z-API:", res.status, (await res.text()).slice(0, 500));
    throw new Error(`Z-API respondeu ${res.status}`);
  }
}

export function mensagemAlerta(a: {
  numero: string;
  cliente: string | null;
  tribunal: string;
  movimentacao: string;
  dataHora: string;
  resumo: string | null;
  link: string | null;
}): string {
  const data = new Date(a.dataHora).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  return [
    "*Nova movimentação*",
    `Processo ${formatarCNJ(a.numero)}${a.cliente ? ` (${a.cliente})` : ""} · ${a.tribunal.toUpperCase()}`,
    `*${a.movimentacao}* em ${data}`,
    a.resumo,
    a.link,
  ].filter(Boolean).join("\n");
}
