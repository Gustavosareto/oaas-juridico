import Link from "next/link";
import { Escolha } from "@/components/escolha";
import { exigirUsuario } from "@/lib/auth";
import { formatarCNJ } from "@/lib/cnj";
import { data, tribunal } from "@/lib/formato";
import { semErro } from "@/lib/supabase/server";
import { Abas, Cabecalho, ICONES, Icone } from "../ui";
import { FormFiltros } from "./form-filtros";

type Filtros = { q?: string; tribunal?: string; responsavel?: string; status?: string; novidade?: string; pagina?: string };
type Linha = {
  id: string; numero_cnj: string; cliente_nome: string | null; classe: string | null; tribunal: string;
  responsavel: { nome: string } | null; movimentacoes: { nome: string; data_hora: string }[];
};

const POR_PAGINA = 50;
const NENHUM = "00000000-0000-0000-0000-000000000000";

export default async function Processos({ searchParams }: { searchParams: Promise<Filtros> }) {
  const { supabase } = await exigirUsuario();
  const f = await searchParams;
  const status = f.status ?? "ativo";
  const pagina = Math.max(1, Number(f.pagina) || 1);

  // Promise.resolve dispara a consulta uma vez só (o builder refaz o fetch a cada await)
  const novidades = Promise.resolve(supabase.rpc("processos_com_novidade", { p_desde: new Date(Date.now() - 7 * 86400_000).toISOString() }));
  const recentes = f.novidade ? await novidades : null; // o filtro "Com novidade" precisa dos ids antes da consulta principal
  if (recentes) semErro(recentes);

  let consulta = supabase.from("processos")
    .select("id, numero_cnj, cliente_nome, classe, tribunal, responsavel:usuarios(nome), movimentacoes(nome, data_hora)", { count: "exact" })
    .order("data_hora", { referencedTable: "movimentacoes", ascending: false })
    .limit(1, { referencedTable: "movimentacoes" })
    .order("ultima_movimentacao_em", { ascending: false, nullsFirst: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (status !== "todos") consulta = consulta.eq("status", status);
  if (f.tribunal) consulta = consulta.eq("tribunal", f.tribunal);
  if (f.responsavel) consulta = consulta.eq("responsavel_id", f.responsavel);
  if (recentes) consulta = consulta.in("id", recentes.data?.length ? recentes.data : [NENHUM]);
  if (f.q) {
    const q = f.q.replace(/[",()*%\\]/g, " ").trim();
    const digitos = q.replace(/\D/g, "");
    const termos = [`cliente_nome.ilike."*${q}*"`];
    if (digitos.length >= 4) termos.push(`numero_cnj.like.*${digitos}*`);
    if (q) consulta = consulta.or(termos.join(","));
  }
  const res = await Promise.all([
    consulta.overrideTypes<Linha[]>(),
    novidades,
    supabase.rpc("tribunais_do_escritorio"),
    supabase.from("usuarios").select("id, nome").order("nome"),
  ]);
  semErro(...res);
  const [{ data: linhas, count }, { data: recentesIds }, { data: tribunais }, { data: equipe }] = res;
  const comNovidade = new Set<string>(recentesIds ?? []);
  const opcoesTribunal: string[] = tribunais ?? [];
  // monta a URL mantendo os filtros atuais; trocar qualquer filtro volta para a página 1
  const url = (mudar: Partial<Filtros>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, pagina: undefined, ...mudar })) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `/processos?${s}` : "/processos";
  };
  const filtrando = !!(f.q || f.tribunal || f.responsavel || f.novidade);
  const semFiltros = url({ q: undefined, tribunal: undefined, responsavel: undefined, novidade: undefined });

  return (
    <>
      <Cabecalho
        titulo="Processos"
        descricao="Checados todos os dias a partir das 06:00 na base oficial do CNJ"
        acoes={<Link href="/processos/novo" className="btn btn-pri"><Icone d={ICONES.mais} />Adicionar processos</Link>}
      />

      <div className="flex flex-col gap-3">
        <Abas rotulo="Status" itens={[
          { href: url({ status: undefined }), rotulo: "Ativos", ativo: status === "ativo" },
          { href: url({ status: "arquivado" }), rotulo: "Arquivados", ativo: status === "arquivado" },
          { href: url({ status: "todos" }), rotulo: "Todos", ativo: status === "todos" },
        ]} />

        {/* key: na navegação no cliente os campos não-controlados guardariam o valor antigo (ex.: após "Limpar") */}
        <FormFiltros key={url({})} aria-label="Busca e filtros" className="flex flex-wrap items-center gap-2">
          {f.status && <input type="hidden" name="status" value={f.status} />}
          <label className="relative min-w-0 flex-[1_1_240px]">
            <span className="sr-only">Buscar por número ou cliente</span>
            <Icone d={ICONES.busca} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave" />
            <input className="input pl-9" type="search" name="q" maxLength={100} defaultValue={f.q} placeholder="Buscar número ou cliente" />
          </label>
          <label className="flex-[1_1_150px] sm:flex-none">
            <span className="sr-only">Tribunal</span>
            <Escolha name="tribunal" enviarAoMudar className="sm:w-auto" defaultValue={f.tribunal ?? ""} opcoes={[
              { value: "", label: "Todos os tribunais" },
              ...opcoesTribunal.map((t) => ({ value: t, label: tribunal(t) })),
            ]} />
          </label>
          <label className="flex-[1_1_150px] sm:flex-none">
            <span className="sr-only">Responsável</span>
            <Escolha name="responsavel" enviarAoMudar className="sm:w-auto" defaultValue={f.responsavel ?? ""} opcoes={[
              { value: "", label: "Todos os responsáveis" },
              ...(equipe ?? []).map((u) => ({ value: u.id, label: u.nome })),
            ]} />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-borda bg-white px-3 text-sm shadow-[0_1px_1px_rgb(0_0_0/0.03)] transition-colors duration-150 hover:bg-neutral-50 has-[:checked]:border-acento/40 has-[:checked]:bg-acento/5 has-[:checked]:text-acento sm:min-h-9">
            <input type="checkbox" name="novidade" value="1" defaultChecked={!!f.novidade} className="size-4 accent-acento" />
            Com novidade
          </label>
          <button className="btn btn-sec">Filtrar</button>
          {filtrando && <Link href={semFiltros} className="btn btn-fantasma">Limpar</Link>}
        </FormFiltros>
      </div>

      <section className="card overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead><tr><th className="th">Número</th><th className="th">Cliente</th><th className="th hidden md:table-cell">Tribunal</th><th className="th"><span className="md:hidden">Última mov.</span><span className="hidden md:inline">Última movimentação</span></th><th className="th hidden lg:table-cell">Responsável</th></tr></thead>
          <tbody className="[&_tr:last-child_td]:border-b-0">
            {(linhas ?? []).map((p) => {
              const nova = comNovidade.has(p.id);
              const ultima = p.movimentacoes[0];
              return (
                <tr key={p.id} className="group relative cursor-pointer transition-colors duration-150 hover:bg-neutral-50/80">
                  <td className="td whitespace-nowrap">
                    {/* ::after estica o link sobre a linha inteira: alvo de clique grande sem aninhar <a> na <tr> */}
                    <Link href={`/processos/${p.id}`} className="rounded-sm font-mono text-[13px] font-medium text-tinta underline-offset-4 after:absolute after:inset-0 group-hover:text-acento group-hover:underline">{formatarCNJ(p.numero_cnj)}</Link>
                    {nova && <span className="pill pill-acento ml-2 py-0 text-[11px]">Novo</span>}
                    <div className="text-xs text-suave md:hidden">{tribunal(p.tribunal)}</div>
                  </td>
                  <td className="td"><div className="font-medium">{p.cliente_nome ?? <span className="font-normal text-suave">—</span>}</div><div className="text-xs text-suave">{p.classe}</div>{p.responsavel && <div className="text-xs text-suave lg:hidden">Resp.: {p.responsavel.nome}</div>}</td>
                  <td className="td hidden whitespace-nowrap md:table-cell"><span className="pill pill-neutro">{tribunal(p.tribunal)}</span></td>
                  <td className="td">{ultima ? <><div>{ultima.nome}</div><div className="text-xs tabular-nums text-suave">{data(ultima.data_hora)}</div></> : <span className="text-suave">Aguardando DataJud</span>}</td>
                  <td className="td hidden whitespace-nowrap lg:table-cell">{p.responsavel?.nome ?? <span className="text-suave">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!linhas?.length && (
          <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
            <p className="text-sm text-suave">{filtrando ? "Nenhum processo com esses filtros." : "Nenhum processo por aqui ainda."}</p>
            {filtrando
              ? <Link href={semFiltros} className="btn btn-sec">Limpar filtros</Link>
              : <Link href="/processos/novo" className="btn btn-sec"><Icone d={ICONES.mais} />Adicionar processos</Link>}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borda px-4 py-2.5 text-[13px] text-suave">
          <span className="tabular-nums">{count ?? 0} processos{(count ?? 0) > POR_PAGINA && ` · página ${pagina} de ${Math.ceil((count ?? 0) / POR_PAGINA)}`}</span>
          <div className="flex gap-2">
            {pagina > 1 && <Link className="btn btn-sec" href={url({ pagina: String(pagina - 1) })}>Anterior</Link>}
            {(count ?? 0) > pagina * POR_PAGINA && <Link className="btn btn-sec" href={url({ pagina: String(pagina + 1) })}>Próxima</Link>}
          </div>
        </div>
      </section>
    </>
  );
}
