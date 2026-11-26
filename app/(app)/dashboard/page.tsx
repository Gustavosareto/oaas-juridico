import Link from "next/link";
import { exigirUsuario, ultimaChecagem } from "@/lib/auth";
import { semErro } from "@/lib/supabase/server";
import { formatarCNJ } from "@/lib/cnj";
import { dataHora, tribunal } from "@/lib/formato";
import { formatarTelefone } from "@/lib/whatsapp";
import { Cabecalho, ICONES, Icone, PillAlerta } from "../ui";

type Novidade = { id: string; nome: string; resumo_ia: string | null; criado_em: string; processo: { id: string; numero_cnj: string; cliente_nome: string | null; tribunal: string } };
type Alerta = { id: string; status: "enviado" | "falhou" | "pendente"; destino: string; tentativas: number; criado_em: string; mov: { nome: string } };

export default async function Dashboard() {
  const { supabase, usuario } = await exigirUsuario();
  const desde = (dias: number) => new Date(Date.now() - dias * 86400_000).toISOString();
  const contar = (tabela: string) => supabase.from(tabela).select("id", { count: "exact", head: true });

  const res = await Promise.all([
    contar("processos").eq("status", "ativo"),
    contar("processos").eq("status", "arquivado"),
    contar("movimentacoes").eq("carga_inicial", false).gte("criado_em", desde(1)),
    contar("movimentacoes").eq("carga_inicial", false).gte("criado_em", desde(7)),
    supabase.from("movimentacoes")
      .select("id, nome, resumo_ia, criado_em, processo:processos(id, numero_cnj, cliente_nome, tribunal)")
      .eq("carga_inicial", false).order("criado_em", { ascending: false }).limit(6).overrideTypes<Novidade[]>(),
    supabase.from("alertas").select("id, status, destino, tentativas, criado_em, mov:movimentacoes(nome)")
      .order("criado_em", { ascending: false }).limit(6).overrideTypes<Alerta[]>(),
    ultimaChecagem(),
    contar("alertas").eq("status", "falhou"),
  ]);
  semErro(...res.slice(0, 6), res[7]); // checagem é informativa: sem linha ainda não é erro
  const [ativos, arquivados, m24, m7, { data: novidades }, { data: alertas }, { data: chk }, { count: falhas }] = res;
  const chkOk = !!chk?.terminado_em && chk.erros === 0;
  const novo = !ativos.count && !arquivados.count; // conta recém-criada: guia em vez de painel vazio

  const cartoes = [
    { rotulo: "Processos ativos", valor: ativos.count ?? 0, sub: `${arquivados.count ?? 0} arquivados` },
    { rotulo: "Novidades · 24 h", valor: m24.count ?? 0, sub: "movimentações novas" },
    { rotulo: "Novidades · 7 dias", valor: m7.count ?? 0, sub: "movimentações novas" },
  ];

  return (
    <>
      <Cabecalho
        titulo={`Olá, ${usuario.nome.split(" ")[0]}`}
        descricao={`${m24.count ?? 0} ${m24.count === 1 ? "novidade" : "novidades"} nas últimas 24 horas`}
        acoes={!novo && <Link href="/processos/novo" className="btn btn-pri"><Icone d={ICONES.mais} />Adicionar processos</Link>}
      />

      {!!falhas && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800">
          <span><strong className="font-semibold">{falhas} {falhas === 1 ? "alerta não chegou" : "alertas não chegaram"} no WhatsApp.</strong> Reenvie para não perder prazos.</span>
          <Link href="/alertas?status=falhou" className="btn btn-sec border-red-200 text-red-800 hover:border-red-300 hover:bg-red-50">Ver e reenviar</Link>
        </div>
      )}

      {novo && (
        <section aria-labelledby="passos" className="card flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs font-medium text-suave"><span>Primeiros passos</span><span>2 de 3</span></div>
            <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
              <span className="h-1 rounded-full bg-preto" /><span className="h-1 rounded-full bg-preto" /><span className="h-1 rounded-full bg-neutral-200" />
            </div>
            <h2 id="passos" className="mt-1 text-lg font-semibold tracking-tight">Falta um passo para receber os alertas</h2>
          </div>
          <ol className="flex flex-col gap-3 text-sm">
            {["Conta criada", "OAB e WhatsApp cadastrados"].map((t) => (
              <li key={t} className="flex items-center gap-3 text-suave">
                <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-green-100 text-green-700"><Icone d="M5 12l5 5L20 7" tamanho={13} /></span>
                <span className="line-through decoration-neutral-300">{t}</span><span className="sr-only">(concluído)</span>
              </li>
            ))}
            <li className="flex flex-wrap items-center gap-3">
              <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-white text-xs font-semibold ring-1 ring-preto">3</span>
              <span className="flex-1 font-medium">Adicione os processos que você acompanha</span>
              <Link href="/processos/novo" className="btn btn-pri w-full sm:w-auto"><Icone d={ICONES.mais} />Adicionar processos</Link>
            </li>
          </ol>
        </section>
      )}

      {/* faixa única de indicadores com divisórias (gap-px sobre fundo da borda) */}
      <section aria-label="Indicadores" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-borda bg-borda lg:grid-cols-4">
        {cartoes.map((c) => (
          <div key={c.rotulo} className="flex min-w-0 flex-col gap-1 bg-white p-4 sm:p-5">
            <div className="text-[13px] text-suave">{c.rotulo}</div>
            <div className="text-[28px] font-semibold leading-tight tabular-nums tracking-tight">{c.valor}</div>
            <div className="text-xs text-suave">{c.sub}</div>
          </div>
        ))}
        <div className="flex min-w-0 flex-col gap-1 bg-white p-4 sm:p-5">
          <div className="text-[13px] text-suave">Última checagem</div>
          <div className="flex min-h-[35px] items-center gap-2 text-base font-semibold tabular-nums">
            <span aria-hidden="true" className={`size-2 flex-none rounded-full ${chkOk ? "bg-green-500" : "bg-amber-500"}`} />
            {chk?.terminado_em ? dataHora(chk.terminado_em) : "Ainda não rodou"}
          </div>
          <div className="text-xs text-suave">
            {chk?.terminado_em ? `${chk.processos_checados} checados · ${chk.novas_movimentacoes} novas · ${chk.erros} erros` : "Roda todo dia a partir das 06:00"}
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-borda px-5 py-3.5">
            <h2 className="subtitulo">Novidades nos processos</h2>
            <Link href="/processos?novidade=1" className="btn btn-fantasma -mr-2 min-h-8 gap-1 px-2 text-[13px] sm:min-h-8">Ver todos<Icone d={ICONES.seta} tamanho={14} /></Link>
          </div>
          <ol>
            {(novidades ?? []).map((n) => (
              <li key={n.id} className="border-b border-neutral-100 last:border-b-0">
                <Link href={`/processos/${n.processo.id}`} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 px-5 py-4 transition-colors duration-150 hover:bg-neutral-50">
                  <span aria-hidden="true" className="mt-0.5 grid size-7 place-items-center rounded-full bg-acento/10 text-acento">
                    <Icone d="M4 4h10l6 6v10H4zM14 4v6h6" tamanho={14} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="text-sm font-semibold">{n.nome}</span>
                      <span className="text-xs tabular-nums text-suave">{dataHora(n.criado_em)}</span>
                    </div>
                    {n.resumo_ia && <p className="line-clamp-2 text-sm leading-relaxed text-neutral-600">{n.resumo_ia}</p>}
                    <div className="flex flex-wrap gap-x-2 text-xs text-suave">
                      <span className="font-mono">{formatarCNJ(n.processo.numero_cnj)}</span>
                      {n.processo.cliente_nome && <><span aria-hidden="true">·</span><span>{n.processo.cliente_nome}</span></>}
                      <span aria-hidden="true">·</span><span>{tribunal(n.processo.tribunal)}</span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
          {!novidades?.length && (
            <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
              <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-neutral-100 text-suave"><Icone d="M4 4h10l6 6v10H4zM14 4v6h6" tamanho={18} /></span>
              <p className="max-w-xs text-sm text-suave">Nenhuma movimentação nova ainda. Assim que algo mudar, aparece aqui e no WhatsApp.</p>
              {!novo && (ativos.count ?? 0) === 0 && <Link href="/processos/novo" className="btn btn-sec">Cadastrar processos</Link>}
            </div>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-borda px-5 py-3.5">
            <h2 className="subtitulo">Últimos alertas</h2>
            <Link href="/alertas" className="btn btn-fantasma -mr-2 min-h-8 gap-1 px-2 text-[13px] sm:min-h-8">Ver alertas<Icone d={ICONES.seta} tamanho={14} /></Link>
          </div>
          <ul>
            {(alertas ?? []).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3 last:border-b-0">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">{a.mov.nome}</span>
                  <span className="truncate text-xs text-suave">{formatarTelefone(a.destino)} · {dataHora(a.criado_em)}</span>
                </div>
                <PillAlerta status={a.status} tentativas={a.tentativas} />
              </li>
            ))}
          </ul>
          {!alertas?.length && <p className="px-5 py-12 text-center text-sm text-suave">Nenhum alerta enviado ainda.</p>}
        </section>
      </div>
    </>
  );
}
