import { exigirUsuario } from "@/lib/auth";
import { Cabecalho } from "../ui";
import { FormLeis } from "./form";

export const maxDuration = 60; // duas chamadas à IA dentro da server action

export default async function Leis() {
  const { usuario } = await exigirUsuario();
  return (
    <>
      <Cabecalho titulo="Consulta de leis" descricao="Pergunte em linguagem comum. A resposta cita só artigos da Constituição e dos principais códigos federais." />
      <FormLeis nome={usuario.nome.split(" ")[0]} />
    </>
  );
}
