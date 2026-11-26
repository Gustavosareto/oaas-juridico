"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { formatarCNJ, validarCNJ } from "@/lib/cnj";
import { tribunal } from "@/lib/formato";
import { Icone } from "../../ui";
import { adicionarProcessos, type Resultado } from "./actions";

const LIMITE = 200;
const OK = "M5 12l5 5L20 7";
const X = "M6 6l12 12M18 6 6 18";

/** Uma linha por processo: "número" ou "número;cliente" (CSV com vírgula, ponto e vírgula ou tab). */
function lerLinhas(texto: string) {
  return texto.split(/\r?\n/).map((l) => l.trim()).filter((l, i) => l && !(i === 0 && /^"?numero/i.test(l))) // cabeçalho só na 1ª linha
    .map((l) => {
      const [entrada, cliente] = l.split(/[;,\t]/);
      return { entrada: entrada.trim(), cliente: cliente?.trim().replace(/^"|"$/g, "") || null };
    });
}

export function FormNovo() {
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [enviando, iniciar] = useTransition();

  const { validos, invalidos } = useMemo(() => {
    const validos = new Map<string, { numero: string; tribunal: string; cliente: string | null }>();
    const invalidos: { entrada: string; motivo: string }[] = [];
    for (const l of lerLinhas(texto)) {
      const r = validarCNJ(l.entrada);
      if (r.ok) validos.set(r.numero, { numero: r.numero, tribunal: r.tribunal, cliente: l.cliente });
      else invalidos.push({ entrada: l.entrada, motivo: r.motivo });
    }
    return { validos: [...validos.values()], invalidos };
  }, [texto]);

  // sucesso e campo vazio: o próximo passo natural é ver a lista (colar mais números volta ao botão Monitorar)
  const concluido = !!resultado && !resultado.erro && !texto;

  const enviar = () => iniciar(async () => {
    try {
      const r = await adicionarProcessos(validos.map((v) => ({ numero: v.numero, cliente: v.cliente })));
      if (!r) return; // sessão expirou: a action redirecionou para o login
      setResultado(r);
      if (r.erro) toast.error(r.erro);
      else {
        setTexto(""); // só no sucesso: no erro, mantém os números colados para tentar de novo
        toast.success(r.adicionados ? `${r.adicionados} ${r.adicionados === 1 ? "processo adicionado" : "processos adicionados"}.` : "Nenhum processo novo: todos já eram monitorados.");
      }
    } catch {
      // reenviar é seguro: o servidor ignora números já cadastrados
      toast.error("Não foi possível concluir o envio (conexão ou tempo esgotado). Seus números continuam aqui, tente de novo.");
    }
  });

  const lerArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    // 200 números cabem em poucos KB; arquivo grande só travaria a aba
    if (f.size > 1_000_000) return void toast.error("Arquivo grande demais (máximo 1 MB). Envie só a lista de números.");
    try {
      setTexto(await f.text());
      setResultado(null);
    } catch {
      toast.error("Não foi possível ler o arquivo. Envie um CSV ou texto simples.");
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <section className="card overflow-hidden transition-[border-color,box-shadow] duration-150 has-[textarea:focus]:border-acento has-[textarea:focus]:ring-4 has-[textarea:focus]:ring-acento/15">
        <div className="flex items-center justify-between border-b border-borda px-4 py-3">
          <label htmlFor="numeros" className="subtitulo">Números dos processos</label>
          <span className="text-xs tabular-nums text-suave">{validos.length + invalidos.length} {validos.length + invalidos.length === 1 ? "linha" : "linhas"}</span>
        </div>
        <textarea id="numeros" aria-describedby="dica-numeros" value={texto} onChange={(e) => { setTexto(e.target.value); setResultado(null); }}
          className="block min-h-56 w-full resize-y border-0 bg-transparent px-4 py-3 font-mono text-base leading-relaxed placeholder:text-neutral-400 focus:outline-none sm:text-[13px]"
          placeholder={"1002345-39.2025.8.26.0100\n08045121420258190001;Mariana Costa"} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borda bg-neutral-50/60 px-4 py-3">
          <span id="dica-numeros" className="text-xs text-suave">Um por linha. Para informar o cliente, use <code className="font-mono text-tinta">número;cliente</code>.</span>
          <label className="btn btn-sec has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-acento">
            <Icone d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4" />Importar CSV
            <input type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={lerArquivo} />
          </label>
        </div>
      </section>

      {(validos.length > 0 || invalidos.length > 0) && (
        <section aria-label="Pré-visualização" className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-borda px-4 py-3">
            <h2 className="subtitulo mr-auto">Pré-visualização</h2>
            <span className="pill pill-enviado">{validos.length} {validos.length === 1 ? "válido" : "válidos"}</span>
            {invalidos.length > 0 && <span className="pill pill-falhou">{invalidos.length} {invalidos.length === 1 ? "inválido" : "inválidos"}</span>}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {invalidos.map((i, n) => (
              <li key={`x${n}`} className="grid grid-cols-[20px_minmax(0,1fr)] gap-3 border-b border-neutral-100 bg-red-50/40 px-4 py-2.5">
                <span className="mt-0.5 grid size-5 place-items-center rounded-full bg-red-100 text-red-700"><Icone d={X} tamanho={12} /></span>
                <div className="flex min-w-0 flex-col">
                  <span className="break-all font-mono text-[13px]">{i.entrada}</span>
                  <span className="text-xs text-red-700">{i.motivo}</span>
                </div>
              </li>
            ))}
            {validos.map((v) => (
              <li key={v.numero} className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-3 border-b border-neutral-100 px-4 py-2.5 last:border-b-0">
                <span className="grid size-5 place-items-center rounded-full bg-green-100 text-green-700"><Icone d={OK} tamanho={12} /></span>
                <div className="flex min-w-0 flex-col">
                  <span className="font-mono text-[13px]">{formatarCNJ(v.numero)}</span>
                  {v.cliente && <span className="truncate text-xs text-suave">{v.cliente}</span>}
                </div>
                <span className="pill pill-neutro">{tribunal(v.tribunal)}</span>
              </li>
            ))}
          </ul>
          {invalidos.length > 0 && <p className="border-t border-borda px-4 py-2.5 text-xs text-suave">Os inválidos não serão salvos.</p>}
        </section>
      )}

      {validos.length > LIMITE && <p role="alert" className="aviso-erro">Envie até {LIMITE} números por vez.</p>}

      {resultado && !resultado.erro && (
        <p role="status" className="aviso-ok">
          {resultado.adicionados} adicionados · {resultado.jaExistiam} já eram monitorados
          {resultado.semDados > 0 && ` · ${resultado.semDados} ainda sem dados no DataJud (tentaremos na próxima checagem)`}.{resultado.adicionados > 0 && " A partir da próxima checagem diária, cada novidade chega no WhatsApp."}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-borda pt-5">
        {concluido ? <Link href="/processos" className="btn btn-pri">Ver processos<Icone d="M5 12h14M13 6l6 6-6 6" /></Link> : <>
        <Link href="/processos" className="btn btn-fantasma">Cancelar</Link>
        <button type="button" className="btn btn-pri" disabled={validos.length === 0 || validos.length > LIMITE} aria-disabled={enviando || undefined} aria-busy={enviando || undefined}
          onClick={() => { if (!enviando) enviar(); }}>
          {enviando && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent [animation-duration:600ms] motion-reduce:animate-none" />}
          {enviando ? "Buscando histórico no DataJud…" : `Monitorar ${validos.length} ${validos.length === 1 ? "processo" : "processos"}`}
        </button></>}
      </div>
    </div>
  );
}
