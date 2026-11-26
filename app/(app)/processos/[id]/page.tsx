import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Escolha } from "@/components/escolha";
import { exigirUsuario } from "@/lib/auth";
import { formatarCNJ } from "@/lib/cnj";
import { data, dataHora, tribunal } from "@/lib/formato";
import { semErro } from "@/lib/supabase/server";
import { formatarTelefone } from "@/lib/whatsapp";
import { BotaoEnviar } from "../../../botao-enviar";
import { Cabecalho, ICONES, Icone, PillAlerta } from "../../ui";
import { atualizarProcesso } from "./actions";
import { MenuProcesso } from "./menu-processo";

type Mov = { id: string; codigo: number | null; nome: string; data_hora: string; resumo_ia: string | null; complemento: { nome?: string; descricao?: string }[] | null; carga_inicial: boolean };
type Alerta = { id: string; status: "enviado" | "falhou" | "pendente"; tentativas: number; destino: string; erro: string | null; criado_em: string; enviado_em: string | null; mov: { nome: string } };
type Parte = { polo?: string; nome?: string };

const POR_PAGINA = 20;

// 1 … 4 5 6 … 30: primeira, última e as vizinhas da atual
function numerosPagina(atual: number, total: number): (number | null)[] {
  const ns = [...new Set([1, atual - 1, atual, atual + 1, total])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  return ns.flatMap((n, i) => (i && n - ns[i - 1] > 1 ? [null, n] : [n]));
}

export default async function Detalhe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pag?: string }> }) {
  const { id } = await params;
  const { pag } = await searchParams;
  const pagina = Math.max(1, Math.floor(Number(pag)) || 1);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound(); // id inválido daria erro no banco, não 404
  const { supabase } = await exigirUsuario();
  const res = await Promise.all([
    supabase.from("processos").select("*, responsavel:usuarios(nome, oab_numero, oab_uf)").eq("id", id).maybeSingle(),
    supabase.from("movimentacoes").select("id, codigo, nome, data_hora, resumo_ia, complemento, carga_inicial", { count: "exact" })
      .eq("processo_id", id).order("data_hora", { ascending: false }).range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1).overrideTypes<Mov[]>(),
    supabase.from("alertas").select("id, status, tentativas, destino, erro, criado_em, enviado_em, mov:movimentacoes(nome)")
      .eq("processo_id", id).order("criado_em", { ascending: false }).limit(50).overrideTypes<Alerta[]>(),
    supabase.from("usuarios").select("id, nome").order("nome"),
  ]);
  if (res[1].error?.code === "PGRST103") redirect(`/processos/${id}`); // página além da última (URL editada à mão)
  semErro(...res);
  const [{ data: p }, { data: movs, count: totalMovs }, { data: alertas }, { data: equipe }] = res;
  if (!p) notFound();
  const paginas = Math.ceil((totalMovs ?? 0) / POR_PAGINA);
  const linkPagina = (n: number) => `/processos/${p.id}?pag=${n}#linha-do-tempo`;

  const partes: Parte[] = Array.isArray(p.partes) ? p.partes : [];
  const ativo = p.status === "ativo";
  const detalhes: [string, React.ReactNode][] = [
    ["Tribunal", tribunal(p.tribunal)],
    ["Órgão julgador", p.orgao_julgador ?? "—"],
    ["Responsável", p.responsavel ? <>{p.responsavel.nome}<span className="block text-xs text-suave">OAB/{p.responsavel.oab_uf} {p.responsavel.oab_numero}</span></> : "—"],
    ["Última checagem", dataHora(p.ultima_checagem)],
    ["Monitorado desde", data(p.criado_em)],
  ];

  return (
    <>
      <Cabecalho
        voltar={{ href: "/processos", rotulo: "Processos" }}
        titulo={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="break-all font-mono text-xl font-medium sm:text-[22px]">{formatarCNJ(p.numero_cnj)}</span>
            <span className={`pill ${ativo ? "pill-enviado" : "pill-neutro"}`}>{ativo ? "Monitorando" : "Arquivado"}</span>
          </span>
        }
        descricao={[p.classe, p.assunto].filter(Boolean).join(" · ") || "Aguardando dados do DataJud"}
        acoes={<MenuProcesso id={p.id} ativo={ativo} />}
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* propriedades primeiro no DOM: no celular aparecem antes da linha do tempo */}
        <aside className="flex flex-col gap-5 lg:order-last">
          <section className="card">
            <h2 className="subtitulo border-b border-borda px-4 py-3">Detalhes</h2>
            <dl className="flex flex-col px-4 py-1.5 text-sm">
              {detalhes.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[128px_minmax(0,1fr)] gap-3 py-2">
                  <dt className="text-suave">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card">
            <h2 className="subtitulo border-b border-borda px-4 py-3">Cliente e responsável</h2>
            <form action={atualizarProcesso} className="flex flex-col gap-3 p-4">
              <input type="hidden" name="id" value={p.id} />
              <label className="campo">Cliente<input className="input" id="cliente_nome" name="cliente_nome" maxLength={200}defaultValue={p.cliente_nome ?? ""} placeholder="Nome do cliente" /></label>
              <label className="campo">Responsável
                <Escolha name="responsavel_id" defaultValue={p.responsavel_id ?? ""} opcoes={[
                  { value: "", label: "Sem responsável (vai para o número do escritório)" },
                  ...(equipe ?? []).map((u) => ({ value: u.id, label: u.nome })),
                ]} />
              </label>
              <BotaoEnviar className="btn btn-sec self-start">Salvar</BotaoEnviar>
            </form>
            <div className="flex flex-col gap-2 border-t border-borda p-4">
              <h3 className="text-xs font-medium text-suave">Partes</h3>
              {partes.length > 0 ? (
                <ul className="flex flex-col gap-2 text-sm">
                  {partes.map((pt, i) => <li key={i} className="flex flex-col"><span className="text-xs text-suave">{pt.polo}</span>{pt.nome}</li>)}
                </ul>
              ) : (
                <p className="text-[13px] text-suave">A API pública do DataJud não informa as partes do processo.</p>
              )}
            </div>
          </section>

          <section className="card overflow-hidden">
            <h2 className="subtitulo border-b border-borda px-4 py-3">Alertas enviados</h2>
            <ul>
              {(alertas ?? []).map((a) => (
                <li key={a.id} className="flex flex-col gap-1 border-b border-neutral-100 px-4 py-3 last:border-b-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium">{a.mov.nome}</span>
                    <PillAlerta status={a.status} tentativas={a.tentativas} />
                  </div>
                  <span className="text-xs text-suave">
                    {formatarTelefone(a.destino)} · {dataHora(a.enviado_em ?? a.criado_em)}{a.erro && ` · ${a.erro}`}
                  </span>
                </li>
              ))}
            </ul>
            {!alertas?.length && <p className="px-4 py-6 text-sm text-suave">Nenhum alerta para este processo.</p>}
          </section>
        </aside>

        <section id="linha-do-tempo" className="flex min-w-0 scroll-mt-6 flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">Linha do tempo</h2>
            <span className="text-xs text-suave">{totalMovs ?? 0} movimentações{paginas > 1 && ` · página ${pagina} de ${paginas}`} · fonte: DataJud (CNJ)</span>
          </div>
          <ol className="flex flex-col">
            {(movs ?? []).map((m) => (
              <li key={m.id} className="group relative grid grid-cols-[24px_minmax(0,1fr)] gap-3 pb-7 last:pb-0">
                <span aria-hidden="true" className="absolute bottom-0 left-[11.5px] top-6 w-px bg-borda group-last:hidden" />
                <span aria-hidden="true" className="relative mt-1 grid size-6 place-items-center">
                  <span className={`size-2.5 rounded-full ring-4 ring-white ${m.carga_inicial ? "bg-neutral-300" : "bg-acento"}`} />
                </span>
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                    <span className="text-sm font-semibold">{m.nome}</span>
                    <span className="text-xs tabular-nums text-suave">{dataHora(m.data_hora)}</span>
                    {m.codigo != null && <span className="font-mono text-[11px] text-suave">cód. {m.codigo}</span>}
                  </div>
                  {m.resumo_ia && (
                    <div className="rounded-lg border border-acento/15 bg-acento/[0.03] px-3.5 py-3 text-sm leading-relaxed">
                      <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-acento"><Icone d={ICONES.ia} tamanho={13} />Em linguagem simples (IA)</span>
                      {m.resumo_ia}
                    </div>
                  )}
                  {m.complemento && <div className="text-[13px] text-suave">{m.complemento.map((c) => c.nome ?? c.descricao).filter(Boolean).join(" · ")}</div>}
                  {m.carga_inicial && <div className="text-xs text-suave">Importada na carga inicial (sem alerta)</div>}
                </div>
              </li>
            ))}
          </ol>
          {paginas > 1 && (
            <nav aria-label="Páginas da linha do tempo" className="flex flex-wrap items-center justify-center gap-1.5 border-t border-borda pt-5">
              {pagina > 1 && <Link className="btn btn-sec" href={linkPagina(pagina - 1)}>Anterior</Link>}
              {numerosPagina(pagina, paginas).map((n, i) => n === null
                ? <span key={`r${i}`} aria-hidden="true" className="px-1 text-suave">…</span>
                : <Link key={n} href={linkPagina(n)} aria-current={n === pagina ? "page" : undefined} aria-label={`Página ${n}`}
                    className={`btn min-w-10 justify-center tabular-nums ${n === pagina ? "btn-pri" : "btn-sec"}`}>{n}</Link>)}
              {pagina < paginas && <Link className="btn btn-sec" href={linkPagina(pagina + 1)}>Próxima</Link>}
            </nav>
          )}
          {!movs?.length && (
            <p className="rounded-lg border border-dashed border-borda px-4 py-10 text-center text-sm text-suave">
              Ainda sem movimentações. O DataJud pode levar alguns dias para indexar processos novos.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
