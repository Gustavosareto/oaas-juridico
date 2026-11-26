import Link from "next/link";
import { BotaoEnviar } from "../botao-enviar";
import { cadastrar, entrar } from "./actions";
import { CampoSenha } from "./campo-senha";

export function FormAcesso({ pagina, aviso }: { pagina: "login" | "cadastro"; aviso?: string }) {
  const login = pagina === "login";
  const aba = (ativa: boolean) =>
    `flex min-h-10 flex-1 items-center justify-center rounded-md text-sm font-medium transition-[background-color,color,box-shadow] duration-150 sm:min-h-9 ${ativa ? "bg-white text-tinta shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-suave hover:text-tinta"}`;
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{login ? "Entrar no Andamento" : "Criar conta do escritório"}</h1>
        <p className="text-sm text-suave">
          {login ? "Bem-vindo de volta. Seus processos estão sendo acompanhados." : "Leva 2 minutos. Depois você informa sua OAB e o WhatsApp."}
        </p>
      </div>
      <nav className="flex gap-0.5 rounded-lg bg-neutral-100 p-0.5" aria-label="Acesso">
        <Link href="/login" className={aba(login)} aria-current={login ? "page" : undefined}>Entrar</Link>
        <Link href="/cadastro" className={aba(!login)} aria-current={login ? undefined : "page"}>Criar conta</Link>
      </nav>
      {aviso && <p role="status" className="aviso-ok">{aviso}</p>}
      <form action={login ? entrar : cadastrar} className="flex flex-col gap-4">
        <label className="campo">E-mail
          <input className="input min-h-12 sm:min-h-10" type="email" name="email" maxLength={254} required autoComplete="email" placeholder="voce@escritorio.adv.br" />
        </label>
        <div className="campo">
          <div className="flex items-center justify-between">
            <label htmlFor="senha">Senha</label>
            {login && <Link href="/esqueci-senha" className="text-xs font-normal text-suave underline-offset-2 hover:text-tinta hover:underline">Esqueci a senha</Link>}
          </div>
          <CampoSenha id="senha" name="senha" aria-describedby={login ? undefined : "dica-senha"}
            autoComplete={login ? "current-password" : "new-password"} minLength={login ? undefined : 8} />
          {!login && <span id="dica-senha" className="dica">Mínimo de 8 caracteres.</span>}
        </div>
        <BotaoEnviar name="via" value="senha" className="btn btn-pri min-h-12 sm:min-h-10" enviando={login ? "Entrando…" : "Criando conta…"}>{login ? "Entrar" : "Criar conta"}</BotaoEnviar>
        <div className="flex items-center gap-3 text-xs text-suave"><span className="h-px flex-1 bg-borda" />ou<span className="h-px flex-1 bg-borda" /></div>
        <Link href="/entrar-codigo" className="btn btn-sec min-h-12 sm:min-h-10">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></svg>
          Entrar com código por e-mail
        </Link>
      </form>
      <p className="text-xs leading-relaxed text-suave">
        Ao continuar você declara ser advogado inscrito na OAB e aceita os Termos de uso. Dados armazenados no Brasil.
      </p>
    </>
  );
}
