import { redirect } from "next/navigation";
import { Escolha } from "@/components/escolha";
import { CampoMascara } from "@/components/campo-mascara";
import { UFS } from "@/lib/formato";
import { createClient } from "@/lib/supabase/server";
import { BotaoEnviar } from "../botao-enviar";
import { concluirCadastro } from "./actions";

export default async function PrimeiroAcesso() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: usuario } = await supabase.from("usuarios").select("id").eq("id", user.id).maybeSingle();
  if (usuario) redirect("/dashboard");
  const { data: convite } = await supabase.rpc("meu_convite");

  return (
    <div className="flex min-h-dvh flex-col bg-fundo">
      <header className="flex items-center justify-between border-b border-borda bg-white px-5 py-3 sm:px-8">
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-preto text-[11px] text-white">A</span>
          Andamento
        </span>
        <form action="/auth/sair" method="post"><button className="btn btn-fantasma">Sair</button></form>
      </header>

      <main className="flex flex-1 justify-center px-4 py-8 sm:py-14">
        <div className="flex w-full max-w-[600px] flex-col gap-6">
          {/* progresso: a conta já foi criada, falta completar os dados */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs font-medium text-suave"><span>Etapa 2 de 2</span><span>Seus dados</span></div>
            <div className="grid grid-cols-2 gap-1.5" aria-hidden="true">
              <span className="h-1 rounded-full bg-preto" /><span className="h-1 rounded-full bg-preto" />
            </div>
          </div>

          <form action={concluirCadastro} className="card flex flex-col">
            <div className="flex flex-col gap-1.5 border-b border-borda p-[clamp(20px,4vw,32px)]">
              <h1 className="titulo">{convite ? `Bem-vindo ao ${convite}` : "Vamos configurar seu escritório"}</h1>
              <p className="text-sm text-suave">
                {convite
                  ? "Você foi convidado. Complete seus dados para começar a receber os alertas."
                  : "Se você atua sozinho, use seu nome como escritório. Dá para mudar depois."}
              </p>
            </div>

            <div className="flex flex-col gap-7 p-[clamp(20px,4vw,32px)]">

              {!convite && (
                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="mb-3 text-xs font-medium uppercase tracking-wide text-suave">Escritório</legend>
                  <label className="campo">Nome do escritório<input className="input" name="escritorio" maxLength={200} required /></label>
                  <label className="campo">CNPJ (opcional)<CampoMascara mascara="cnpj" className="input" name="cnpj" maxLength={20} autoCapitalize="characters" placeholder="00.000.000/0000-00" /></label>
                </fieldset>
              )}

              <fieldset className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr]">
                <legend className="mb-3 text-xs font-medium uppercase tracking-wide text-suave">Seus dados</legend>
                <label className="campo sm:col-span-3">Seu nome<input className="input" name="nome" maxLength={200} required autoComplete="name" /></label>
                <label className="campo sm:col-span-2">Número da OAB<CampoMascara mascara="digitos" className="input" name="oab_numero" maxLength={10} required inputMode="numeric" /></label>
                <label className="campo">UF
                  <Escolha name="oab_uf" required defaultValue="SP" opcoes={UFS.map((uf) => ({ value: uf, label: uf }))} />
                </label>
                <label className="campo sm:col-span-3">WhatsApp para os alertas
                  <CampoMascara mascara="telefone" className="input" name="whatsapp" maxLength={20} required inputMode="tel" autoComplete="tel" placeholder="(11) 98765-4321" aria-describedby="dica-whats" />
                  <span id="dica-whats" className="dica">Vamos mandar uma mensagem de confirmação para este número.</span>
                </label>
              </fieldset>
            </div>

            <div className="flex justify-end rounded-b-xl border-t border-borda bg-neutral-50/60 px-[clamp(20px,4vw,32px)] py-4">
              <BotaoEnviar className="btn btn-pri w-full sm:w-auto">Concluir e entrar</BotaoEnviar>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
