import { Escolha } from "@/components/escolha";
import { CampoMascara } from "@/components/campo-mascara";
import { exigirUsuario } from "@/lib/auth";
import { data, UFS } from "@/lib/formato";
import { semErro } from "@/lib/supabase/server";
import { formatarTelefone } from "@/lib/whatsapp";
import { BotaoEnviar } from "../../botao-enviar";
import { Cabecalho, ICONES, Icone, iniciais } from "../ui";
import { convidar, removerMembro, salvarEscritorio, salvarMeusDados, testarWhatsApp } from "./actions";

function Secao({ titulo, descricao, children }: { titulo: string; descricao: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-borda py-8 first:pt-2 last:border-b-0 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
      <div className="flex flex-col gap-1">
        <h2 className="subtitulo">{titulo}</h2>
        <p className="text-sm leading-relaxed text-suave">{descricao}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </section>
  );
}

const rodape = "flex flex-wrap items-center justify-end gap-3 rounded-b-xl border-t border-borda bg-neutral-50/60 px-5 py-3";

function Teste({ numero }: { numero: string }) {
  return (
    <form action={testarWhatsApp} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-borda px-4 py-2.5">
      <input type="hidden" name="numero" value={numero} />
      <span className="flex items-center gap-2 text-[13px] text-suave"><Icone d={ICONES.whatsapp} className="text-green-600" />Mensagem de teste para {formatarTelefone(numero)}</span>
      <BotaoEnviar className="btn btn-sec" enviando="Enviando teste…">Enviar teste</BotaoEnviar>
    </form>
  );
}

export default async function Configuracoes() {
  const { supabase, usuario } = await exigirUsuario();
  const admin = usuario.papel === "admin";
  const res = await Promise.all([
    supabase.from("escritorios").select("nome, cnpj, whatsapp_padrao").single(),
    supabase.from("usuarios").select("id, nome, email, oab_numero, oab_uf, whatsapp, papel").order("nome"),
    admin ? supabase.from("convites").select("id, email, papel, criado_em").is("aceito_em", null).order("criado_em") : Promise.resolve({ data: [], error: null }),
  ]);
  semErro(...res);
  const [{ data: escritorio }, { data: equipe }, { data: convites }] = res;
  const remover = (id: string, tipo: string, rotulo: string, quem: string) => (
    <form action={removerMembro}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="tipo" value={tipo} />
      <BotaoEnviar className="btn btn-fantasma text-[13px] hover:bg-red-50 hover:text-red-700" enviando="Removendo…"
        confirmar={tipo === "convite" ? `Cancelar o convite de ${quem}?` : `Remover ${quem} da equipe? Os processos dessa pessoa ficam sem responsável e os alertas vão para o WhatsApp do escritório.`}>{rotulo}</BotaoEnviar>
    </form>
  );

  return (
    <>
      <Cabecalho titulo="Configurações" descricao="Escritório, seus dados e a equipe que acompanha os processos." />

      <div className="flex flex-col">
        <Secao titulo="Escritório" descricao="Cada alerta vai para o WhatsApp do advogado responsável. Processo sem responsável (ou responsável sem número) usa o número do escritório.">
          <form action={salvarEscritorio} className="card">
            <fieldset disabled={!admin} className="min-w-0">
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <label className="campo sm:col-span-2">Nome do escritório<input className="input" name="nome" maxLength={200} defaultValue={escritorio?.nome ?? ""} required /></label>
                <label className="campo">CNPJ<CampoMascara mascara="cnpj" className="input" name="cnpj" maxLength={20} defaultValue={escritorio?.cnpj ?? ""} autoCapitalize="characters" placeholder="00.000.000/0000-00" /></label>
                <label className="campo">WhatsApp do escritório<CampoMascara mascara="telefone" className="input" name="whatsapp_padrao" maxLength={20} inputMode="tel" placeholder="(11) 98765-4321" defaultValue={escritorio?.whatsapp_padrao ? formatarTelefone(escritorio.whatsapp_padrao) : ""} /></label>
              </div>
            </fieldset>
            <div className={rodape}>
              {admin ? <BotaoEnviar className="btn btn-pri">Salvar escritório</BotaoEnviar> : <span className="text-xs text-suave">Só administradores alteram o escritório.</span>}
            </div>
          </form>
          {escritorio?.whatsapp_padrao && <Teste numero={escritorio.whatsapp_padrao} />}
        </Secao>

        <Secao titulo="Meus dados" descricao="Sua OAB aparece nos processos em que você é responsável. Os alertas deles chegam no seu WhatsApp.">
          <form action={salvarMeusDados} className="card">
            <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-4 p-5">
              <label className="campo col-span-2">Nome<input className="input" name="nome" maxLength={200} defaultValue={usuario.nome} required autoComplete="name" /></label>
              <label className="campo">Número da OAB<CampoMascara mascara="digitos" className="input" name="oab_numero" maxLength={10} defaultValue={usuario.oab_numero} required inputMode="numeric" /></label>
              <label className="campo">UF<Escolha name="oab_uf" defaultValue={usuario.oab_uf} opcoes={UFS.map((u) => ({ value: u, label: u }))} /></label>
              <label className="campo col-span-2">Meu WhatsApp<CampoMascara mascara="telefone" className="input" name="whatsapp" maxLength={20} defaultValue={formatarTelefone(usuario.whatsapp)} required inputMode="tel" autoComplete="tel" /></label>
            </div>
            <div className={rodape}><BotaoEnviar className="btn btn-pri">Salvar meus dados</BotaoEnviar></div>
          </form>
          {usuario.whatsapp && <Teste numero={usuario.whatsapp} />}
        </Secao>

        <Secao titulo="Equipe" descricao="Admins gerenciam a equipe e os dados do escritório. Advogados veem e cadastram os processos do escritório.">
          <div className="card overflow-hidden">
            <ul>
              {(equipe ?? []).map((m) => (
                <li key={m.id} className="flex items-center gap-3 border-b border-neutral-100 px-4 py-3 last:border-b-0">
                  <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-600">{iniciais(m.nome)}</span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{m.nome}{m.id === usuario.id && <span className="font-normal text-suave"> (você)</span>}</span>
                    <span className="truncate text-xs text-suave">{m.email} · OAB/{m.oab_uf} {m.oab_numero} · <span className="whitespace-nowrap">{formatarTelefone(m.whatsapp)}</span></span>
                  </div>
                  <span className={`pill ${m.papel === "admin" ? "pill-acento" : "pill-neutro"}`}>{m.papel === "admin" ? "Admin" : "Advogado"}</span>
                  {admin && m.id !== usuario.id && remover(m.id, "membro", "Remover", m.nome)}
                </li>
              ))}
              {(convites ?? []).map((c) => (
                <li key={c.id} className="flex items-center gap-3 border-b border-neutral-100 px-4 py-3 last:border-b-0">
                  <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full border border-dashed border-neutral-300 text-suave"><Icone d="M4 6h16v12H4zM4 7l8 6 8-6" tamanho={14} /></span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{c.email}</span>
                    <span className="text-xs text-suave">Convite enviado em {data(c.criado_em)}</span>
                  </div>
                  <span className="pill pill-pendente">Pendente</span>
                  {remover(c.id, "convite", "Cancelar", c.email)}
                </li>
              ))}
            </ul>
            {admin && (
              <form action={convidar} className="grid items-end gap-3 border-t border-borda bg-neutral-50/60 px-4 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
                <label className="campo">Convidar por e-mail<input className="input" type="email" name="email" maxLength={254} required placeholder="nome@escritorio.adv.br" /></label>
                <label className="campo">Papel<Escolha name="papel" defaultValue="advogado" opcoes={[{ value: "advogado", label: "Advogado" }, { value: "admin", label: "Admin" }]} /></label>
                <BotaoEnviar className="btn btn-pri" enviando="Enviando…">Enviar convite</BotaoEnviar>
              </form>
            )}
          </div>
        </Secao>
      </div>
    </>
  );
}
