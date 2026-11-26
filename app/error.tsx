"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const [tentando, iniciar] = useTransition();
  useEffect(() => console.error(error), [error]);
  return (
    <div className="flex min-h-[60dvh] items-center justify-center px-4 py-10">
      <div role="alert" className="card flex w-full max-w-md flex-col items-start gap-5 p-6 sm:p-8">
        <span className="grid size-10 place-items-center rounded-xl bg-red-50 text-red-700" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 8v5M12 16.5v.01M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></svg>
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight">Algo deu errado</h1>
          <p className="text-sm leading-relaxed text-suave">Não conseguimos carregar esta página. Pode ser uma instabilidade momentânea, tente de novo em instantes.</p>
          {error.digest && <p className="font-mono text-xs text-suave">Código: {error.digest}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          {/* refresh busca os dados do servidor de novo; só reset() reusaria o payload que falhou */}
          <button type="button" onClick={() => iniciar(() => { router.refresh(); reset(); })} aria-disabled={tentando || undefined} className="btn btn-pri">
            {tentando ? "Tentando…" : "Tentar de novo"}
          </button>
          <Link href="/dashboard" className="btn btn-sec">Ir para o painel</Link>
        </div>
      </div>
    </div>
  );
}
