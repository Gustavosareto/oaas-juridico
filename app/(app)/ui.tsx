import Link from "next/link";

const ROTULO = { enviado: "Enviado", falhou: "Falhou", pendente: "Pendente" } as const;
const PONTO = { enviado: "bg-green-600", falhou: "bg-red-600", pendente: "bg-amber-500" } as const;

export function PillAlerta({ status, tentativas }: { status: keyof typeof ROTULO; tentativas: number }) {
  return (
    <span className={`pill pill-${status}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${PONTO[status]}`} />
      {ROTULO[status]}{status !== "enviado" && ` · ${tentativas}/3`}
    </span>
  );
}

export function Icone({ d, tamanho = 16, className }: { d: string; tamanho?: number; className?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}

export const ICONES = {
  mais: "M12 5v14M5 12h14",
  voltar: "M15 18l-6-6 6-6",
  seta: "M5 12h14M13 6l6 6-6 6",
  ok: "M5 12.5l4.5 4.5L19 7.5",
  abaixo: "M6 9l6 6 6-6",
  busca: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5",
  ia: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z",
  whatsapp: "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z",
};

export const iniciais = (nome: string) =>
  nome.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase() || "A";

/** Cabeçalho padrão das telas: migalha de volta, título, descrição e ações à direita. */
export function Cabecalho({ titulo, descricao, voltar, acoes }: {
  titulo: React.ReactNode; descricao?: React.ReactNode; voltar?: { href: string; rotulo: string }; acoes?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 border-b border-borda pb-5">
      {voltar && (
        <Link href={voltar.href} className="-ml-1 inline-flex min-h-8 items-center gap-1 self-start rounded-md px-1 text-[13px] text-suave transition-colors duration-150 hover:text-tinta">
          <Icone d={ICONES.voltar} tamanho={14} />{voltar.rotulo}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="titulo">{titulo}</h1>
          {descricao && <p className="text-sm text-suave">{descricao}</p>}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </div>
    </header>
  );
}

/** Abas segmentadas por link (estado na URL). */
export function Abas({ rotulo, itens }: { rotulo: string; itens: { href: string; rotulo: string; contagem?: number; ativo: boolean }[] }) {
  return (
    <nav aria-label={rotulo} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="inline-flex gap-0.5 rounded-lg bg-neutral-100 p-0.5">
        {itens.map((a) => (
          <Link key={a.href} href={a.href} aria-current={a.ativo ? "page" : undefined}
            className={`flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150 sm:min-h-8 ${a.ativo ? "bg-white text-tinta shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-suave hover:text-tinta"}`}>
            {a.rotulo}
            {a.contagem !== undefined && <span className="tabular-nums text-suave">{a.contagem}</span>}
          </Link>
        ))}
      </div>
    </nav>
  );
}
