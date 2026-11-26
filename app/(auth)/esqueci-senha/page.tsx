import Link from "next/link";
import { BotaoEnviar } from "../../botao-enviar";
import { confirmarCodigo, recuperarSenha } from "../actions";
import { CampoCodigo } from "../campo-codigo";

export default async function EsqueciSenha({ searchParams }: { searchParams: Promise<{ email?: string; aviso?: string }> }) {
  const { email, aviso } = await searchParams;
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{email ? "Digite o código" : "Esqueci a senha"}</h1>
        <p className="text-sm text-suave">
          {email
            ? <>Se houver uma conta com <span className="font-medium text-tinta">{email}</span>, enviamos um código para esse e-mail.</>
            : "Informe o e-mail da sua conta. Vamos enviar um código para você criar uma nova senha."}
        </p>
      </div>
      {aviso && <p role="status" className="aviso-ok">{aviso}</p>}
      {email ? (
        <form action={confirmarCodigo} className="flex flex-col gap-4">
          <input type="hidden" name="email" value={email} />
          <div className="campo">
            <label htmlFor="codigo">Código</label>
            <CampoCodigo id="codigo" name="codigo" autoFocus />
          </div>
          <BotaoEnviar className="btn btn-pri min-h-12 sm:min-h-10" enviando="Confirmando…">Confirmar código</BotaoEnviar>
          <BotaoEnviar formAction={recuperarSenha} formNoValidate className="btn btn-sec min-h-12 sm:min-h-10" enviando="Reenviando…">
            Reenviar código
          </BotaoEnviar>
        </form>
      ) : (
        <form action={recuperarSenha} className="flex flex-col gap-4">
          <label className="campo">E-mail
            <input className="input min-h-12 sm:min-h-10" type="email" name="email" maxLength={254} required autoFocus autoComplete="email" placeholder="voce@escritorio.adv.br" />
          </label>
          <BotaoEnviar className="btn btn-pri min-h-12 sm:min-h-10" enviando="Enviando código…">Enviar código</BotaoEnviar>
        </form>
      )}
      <Link href={email ? "/esqueci-senha" : "/login"} className="text-sm text-suave underline-offset-2 hover:text-tinta hover:underline">
        {email ? "Usar outro e-mail" : "Voltar para entrar"}
      </Link>
    </>
  );
}
