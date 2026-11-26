import Link from "next/link";
import { Icone, ICONES } from "../(app)/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 rounded-md font-semibold tracking-tight">
            <span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-preto text-[11px] text-white">A</span>
            Andamento
          </Link>
          <Link href="/" className="group -mr-1 inline-flex min-h-9 items-center gap-1 rounded-md px-1 text-[13px] text-suave transition-colors duration-150 hover:text-tinta">
            <Icone d={ICONES.voltar} tamanho={14} className="transition-transform duration-150 ease-(--ease-out) group-hover:-translate-x-0.5 motion-reduce:transition-none" />
            Voltar ao início
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="flex w-full max-w-[380px] flex-col gap-6">{children}</div>
        </div>
        <p className="text-xs text-suave">Exclusivo para advogados e escritórios inscritos na OAB.</p>
      </main>

      {/* prévia ilustrativa do produto: o alerta que chega no WhatsApp */}
      <aside aria-hidden="true" className="hidden flex-col justify-center gap-10 overflow-hidden border-l border-borda bg-fundo p-[clamp(40px,5vw,80px)] lg:flex">
        <div className="entrar flex max-w-[480px] flex-col gap-4">
          <h2 className="text-[clamp(26px,2.6vw,36px)] font-semibold leading-[1.15] tracking-tight">
            Saiba de cada movimentação dos seus processos no WhatsApp.
          </h2>
          <p className="text-base leading-relaxed text-suave">
            Checamos todos os dias, na fonte oficial do CNJ, e explicamos cada movimentação em linguagem simples.
          </p>
        </div>
        {/* o alerta "chega" depois do texto e a checagem fecha a cena: mesma entrada da landing */}
        <div className="flex max-w-[440px] flex-col gap-3">
          <div className="entrar rounded-2xl border border-borda bg-white p-4 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.18)] [--atraso:200ms]">
            <div className="flex items-center gap-2 text-xs text-suave">
              <span className="grid size-6 place-items-center rounded-full bg-green-500 text-white"><Icone d={ICONES.whatsapp} tamanho={13} /></span>
              <span className="font-medium text-tinta">Andamento</span> · agora
            </div>
            {/* o DataJud traz o tipo da movimentação, não o teor do ato: o exemplo não pode prometer o resultado */}
            <div className="mt-3 rounded-xl rounded-tl-sm bg-green-50 px-3.5 py-3 text-sm leading-relaxed">
              <span className="font-semibold">Nova movimentação</span>
              <span className="block font-mono text-[12px] text-neutral-600">1002345-39.2025.8.26.0100 · TJSP</span>
              <p className="mt-2 text-neutral-700">
                <span className="font-medium text-tinta">Sentença publicada.</span> O juiz decidiu o processo nesta instância. Confira o teor no tribunal e fique atento ao prazo de recurso.
              </p>
            </div>
          </div>
          <div className="entrar ml-10 flex items-center gap-3 self-start whitespace-nowrap rounded-xl border border-borda bg-white px-4 py-3 text-[13px] shadow-[0_8px_24px_-12px_rgb(0_0_0/0.12)] [--atraso:380ms]">
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-green-500/60 [animation-duration:2s] motion-reduce:hidden" /><span className="relative size-2 rounded-full bg-green-500" /></span>
            Checagem concluída · 128 processos · 3 novidades
          </div>
        </div>
      </aside>
    </div>
  );
}
