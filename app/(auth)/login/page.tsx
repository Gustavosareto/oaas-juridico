import { FormAcesso } from "../form-acesso";

export default async function Login({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  return <FormAcesso pagina="login" {...await searchParams} />;
}
