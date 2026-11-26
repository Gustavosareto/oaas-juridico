import { FormAcesso } from "../form-acesso";

export default async function Cadastro({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  return <FormAcesso pagina="cadastro" {...await searchParams} />;
}
