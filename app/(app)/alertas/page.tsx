import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";
import { formatarCNJ } from "@/lib/cnj";
import { dataHora } from "@/lib/formato";
import { semErro } from "@/lib/supabase/server";
import { formatarTelefone } from "@/lib/whatsapp";
import { BotaoEnviar } from "../../botao-enviar";
import { Abas, Cabecalho, PillAlerta } from "../ui";
import { reenviarAlerta } from "./actions";

type Status = "enviado" | "falhou" | "pendente";
type Alerta = {
  id: string; status: Status; tentativas: number; destino: string; canal: string; erro: string | null; criado_em: string;
  processo: { id: string; numero_cnj: string; cliente_nome: string | null }; mov: { nome: string };
};

const ABAS: { valor?: Status; rotulo: string }[] = [
  { rotulo: "Todos" }, { valor: "enviado", rotulo: "Enviados" }, { valor: "falhou", rotulo: "Falharam" }, { valor: "pendente", rotulo: "Pendentes" },
];

export default async function Alertas({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { supabase } = await exigirUsuario();
  const { status } = await searchParams;
  const filtro = ABAS.find((a) => a.valor === status)?.valor;
  const contar = (s?: Status) => {
    const q = supabase.from("alertas").select("id", { count: "exact", head: true });
    return s ? q.eq("status", s) : q;
  };

  let consulta = supabase.from("alertas")
    .select("id, status, tentativas, destino, canal, erro, criado_em, processo:processos(id, numero_cnj, cliente_nome), mov:movimentacoes(nome)")
    .order("criado_em", { ascending: false }).limit(100);
  if (filtro) consulta = consulta.eq("status", filtro);
  const res = await Promise.all([consulta.overrideTypes<Alerta[]>(), ...ABAS.map((a) => contar(a.valor))]);
  semErro(...res);
  const [{ data: alertas }, ...contagens] = res;
  const falhas = contagens[2].count ?? 0;

  return (
    <>
      <Cabecalho
        titulo="Alertas"
        descricao="Avisos enviados no WhatsApp a cada movimentação nova. Um envio que falha é repetido até 3 vezes."
      />

      {falhas > 0 && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800">
          <span><strong className="font-semibold">{falhas} {falhas === 1 ? "alerta falhou" : "alertas falharam"}.</strong> Confira os números de WhatsApp e reenvie.</span>
          <Link href="/configuracoes" className="btn btn-sec border-red-200 text-red-800 hover:border-red-300 hover:bg-red-50">Revisar números</Link>
        </div>
      )}

      <Abas rotulo="Filtrar por status" itens={ABAS.map((a, i) => ({
        href: a.valor ? `/alertas?status=${a.valor}` : "/alertas", rotulo: a.rotulo, contagem: contagens[i].count ?? 0, ativo: a.valor === filtro,
      }))} />

      <section className="card overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr><th className="th">Quando</th><th className="th">Processo</th><th className="th">Movimentação</th><th className="th hidden md:table-cell">Destino</th><th className="th">Status</th><th className="th"><span className="sr-only">Ações</span></th></tr>
          </thead>
          <tbody className="[&_tr:last-child_td]:border-b-0">
            {(alertas ?? []).map((a) => (
              <tr key={a.id} className="transition-colors duration-150 hover:bg-neutral-50/80">
                <td className="td whitespace-nowrap text-[13px] tabular-nums text-suave">{dataHora(a.criado_em)}</td>
                <td className="td">
                  <Link href={`/processos/${a.processo.id}`} className="rounded-sm font-mono text-[13px] font-medium text-tinta underline-offset-4 hover:text-acento hover:underline">{formatarCNJ(a.processo.numero_cnj)}</Link>
                  <div className="text-xs text-suave">{a.processo.cliente_nome}</div>
                </td>
                <td className="td">{a.mov.nome}<div className="text-xs text-suave md:hidden">{formatarTelefone(a.destino)} · {a.canal === "whatsapp" ? "WhatsApp" : "E-mail"}</div></td>
                <td className="td hidden whitespace-nowrap md:table-cell">{formatarTelefone(a.destino)}<div className="text-xs text-suave">{a.canal === "whatsapp" ? "WhatsApp" : "E-mail"}</div></td>
                <td className="td"><PillAlerta status={a.status} tentativas={a.tentativas} />{a.erro && a.status !== "enviado" && <div className="mt-1.5 max-w-64 text-xs text-red-700">{a.erro}</div>}</td>
                <td className="td text-right">
                  {a.status !== "enviado" && (
                    <form action={reenviarAlerta}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="filtro" value={filtro ?? ""} /><BotaoEnviar className="btn btn-sec" enviando="Enviando…" aria-label={`Reenviar alerta do processo ${formatarCNJ(a.processo.numero_cnj)}`}>Reenviar</BotaoEnviar></form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!alertas?.length && <p className="px-4 py-14 text-center text-sm text-suave">Nenhum alerta aqui.</p>}
      </section>
    </>
  );
}
