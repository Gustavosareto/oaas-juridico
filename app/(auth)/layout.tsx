import { Icone, ICONES } from "../(app)/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-preto text-[11px] text-white">A</span>
          Andamento
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="flex w-full max-w-[380px] flex-col gap-6">{children}</div>
        </div>
        <p className="text-xs text-suave">Exclusivo para advogados e escritórios inscritos na OAB.</p>
      </main>

      {/* prévia ilustrativa do produto: o alerta que chega no WhatsApp */}
      <aside aria-hidden="true" className="hidden flex-col justify-center gap-10 overflow-hidden border-l border-borda bg-fundo p-[clamp(40px,5vw,80px)] lg:flex">
        <div className="flex max-w-[480px] flex-col gap-4">
          <h2 className="text-[clamp(26px,2.6vw,36px)] font-semibold leading-[1.15] tracking-tight">
            Saiba de cada movimentação dos seus processos no WhatsApp.
          </h2>
          <p className="text-base leading-relaxed text-suave">
            Checamos todos os dias, na fonte oficial do CNJ, e explicamos a novidade em linguagem simples.
          </p>
        </div>
        <div className="flex max-w-[440px] flex-col gap-3">
          <div className="rounded-2xl border border-borda bg-white p-4 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.18)]">
            <div className="flex items-center gap-2 text-xs text-suave">
              <span className="grid size-6 place-items-center rounded-full bg-green-500 text-white"><Icone d={ICONES.whatsapp} tamanho={13} /></span>
              <span className="font-medium text-tinta">Andamento</span> · agora
            </div>
            <div className="mt-3 rounded-xl rounded-tl-sm bg-green-50 px-3.5 py-3 text-sm leading-relaxed">
              <span className="font-semibold">Nova movimentação</span> · 1002345-39.2025.8.26.0100
              <p className="mt-1 text-neutral-700">Sentença publicada: o pedido foi julgado procedente. O prazo para recurso começa a contar no próximo dia útil.</p>
            </div>
          </div>
          <div className="ml-10 flex items-center gap-3 rounded-xl border border-borda bg-white px-4 py-3 text-[13px] shadow-[0_8px_24px_-12px_rgb(0_0_0/0.12)]">
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-green-500/60 [animation-duration:2s] motion-reduce:hidden" /><span className="relative size-2 rounded-full bg-green-500" /></span>
            Checagem diária concluída · 128 processos · 3 novidades
          </div>
        </div>
      </aside>
    </div>
  );
}
