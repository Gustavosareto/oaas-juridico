import { BotaoEnviar } from "../../botao-enviar";
import { definirSenha } from "../actions";
import { CampoSenha } from "../campo-senha";

// Só acessível com sessão: o middleware manda para /login quem chega sem o link de recuperação.
export default async function NovaSenha() {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Criar nova senha</h1>
        <p className="text-sm text-suave">Escolha a senha que você vai usar para entrar daqui em diante.</p>
      </div>
      <form action={definirSenha} className="flex flex-col gap-4">
        <div className="campo">
          <label htmlFor="senha">Nova senha</label>
          <CampoSenha id="senha" name="senha" required minLength={8} autoComplete="new-password" aria-describedby="dica-senha" />
          <span id="dica-senha" className="dica">Mínimo de 8 caracteres.</span>
        </div>
        <div className="campo">
          <label htmlFor="confirmar">Confirme a nova senha</label>
          <CampoSenha id="confirmar" name="confirmar" required minLength={8} autoComplete="new-password" />
        </div>
        <BotaoEnviar className="btn btn-pri min-h-12 sm:min-h-10" enviando="Salvando…">Salvar e entrar</BotaoEnviar>
      </form>
    </>
  );
}
