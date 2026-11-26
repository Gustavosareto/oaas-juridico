import { Cabecalho } from "../../ui";
import { FormNovo } from "./form";

export const maxDuration = 60; // a carga inicial consulta o DataJud dentro da server action

const ETAPAS = [
  ["Validamos o número", "Conferimos o dígito verificador de cada CNJ."],
  ["Identificamos o tribunal", "Pelo trecho J.TR do número."],
  ["Buscamos o histórico", "Carga completa no DataJud, sem enviar alertas."],
  ["Checagem diária", "Cada novidade chega no WhatsApp do responsável."],
];

export default function NovoProcesso() {
  return (
    <>
      <Cabecalho
        voltar={{ href: "/processos", rotulo: "Processos" }}
        titulo="Adicionar processos"
        descricao="Cole os números ou importe uma planilha. Você confere tudo antes de salvar."
      />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <FormNovo />
        <aside aria-label="Como funciona" className="rounded-xl bg-neutral-50 p-5 ring-1 ring-inset ring-borda">
          <h2 className="subtitulo mb-4">Como funciona</h2>
          <ol className="flex flex-col">
            {ETAPAS.map(([t, d], i) => (
              <li key={t} className="group relative grid grid-cols-[24px_minmax(0,1fr)] gap-3 pb-5 last:pb-0">
                <span aria-hidden="true" className="absolute bottom-0 left-[11.5px] top-7 w-px bg-borda group-last:hidden" />
                <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-white text-xs font-semibold tabular-nums text-suave ring-1 ring-borda">{i + 1}</span>
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <span className="text-sm font-medium">{t}</span>
                  <span className="text-xs leading-relaxed text-suave">{d}</span>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </>
  );
}
