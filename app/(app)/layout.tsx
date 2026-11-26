import { exigirUsuario, ultimaChecagem } from "@/lib/auth";
import { dataHora } from "@/lib/formato";
import { MenuMobile, Sidebar } from "./sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, usuario } = await exigirUsuario();
  const semana = new Date(Date.now() - 7 * 86400_000).toISOString();
  const [{ data: escritorio }, { count: falhas }, { data: chk, error: erroChk }] = await Promise.all([
    supabase.from("escritorios").select("nome").single(),
    supabase.from("alertas").select("id", { count: "exact", head: true }).eq("status", "falhou").gte("criado_em", semana),
    ultimaChecagem(),
  ]);

  // sidebar não derruba o app se a consulta falhar, mas também não finge que está tudo normal
  const checagem = erroChk && erroChk.code !== "PGRST116"
    ? { ok: false, texto: "Não foi possível consultar a checagem agora" }
    : chk?.terminado_em
    ? { ok: chk.erros === 0, texto: `${dataHora(chk.terminado_em)} · ${chk.processos_checados} processos · ${chk.erros} erros` }
    : { ok: false, texto: "Nenhuma checagem nas últimas 24 h" };

  const menu = {
    escritorio: escritorio?.nome ?? "", nome: usuario.nome, oab: `OAB/${usuario.oab_uf} ${usuario.oab_numero}`,
    papel: usuario.papel, falhas: falhas ?? 0, checagem,
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto lg:block"><Sidebar {...menu} /></aside>
      <MenuMobile {...menu} />
      {/* painel branco recortado sobre o fundo neutro (padrão Attio/Twenty) */}
      <div className="min-w-0 lg:py-2 lg:pr-2">
        <main className="min-h-[calc(100dvh-56px)] bg-white lg:min-h-[calc(100dvh-16px)] lg:rounded-xl lg:border lg:border-borda lg:shadow-[0_1px_3px_rgb(0_0_0/0.04)]">
          <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
