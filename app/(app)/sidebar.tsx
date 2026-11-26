"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ICONES, Icone, iniciais } from "./ui";

const ITENS = [
  { href: "/dashboard", rotulo: "Painel", d: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" },
  { href: "/processos", rotulo: "Processos", d: "M4 4h10l6 6v10H4zM14 4v6h6M8 14h8M8 17h5" },
  { href: "/alertas", rotulo: "Alertas", d: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" },
  { href: "/leis", rotulo: "Leis", d: "M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2zm0 0a2 2 0 0 0 2 2h14M9 7h7M9 11h5" },
  { href: "/configuracoes", rotulo: "Configurações", d: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" },
];

type Props = { escritorio: string; nome: string; oab: string; papel: string; falhas: number; checagem: { ok: boolean; texto: string } };

export function Sidebar(p: Props) {
  const atual = usePathname();
  return (
    <div className="flex min-h-full flex-col gap-5 px-3 py-4">
      <div className="flex items-center gap-2.5 px-2 py-1">
        <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-lg bg-preto text-xs font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)]">
          {iniciais(p.escritorio || "Andamento")}
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{p.escritorio || "Andamento"}</span>
          <span className="text-xs text-suave">Andamento</span>
        </div>
      </div>

      <Link href="/processos/novo" className="btn btn-sec justify-start gap-2 px-2.5">
        <Icone d={ICONES.mais} className="text-suave" />Adicionar processos
      </Link>

      <nav aria-label="Principal" className="flex flex-col gap-0.5">
        {ITENS.map((i) => {
          const ativo = atual === i.href || atual.startsWith(i.href + "/");
          return (
            <Link key={i.href} href={i.href} prefetch aria-current={ativo ? "page" : undefined}
              className={`flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-[background-color,color,box-shadow] duration-150 lg:min-h-9 ${ativo ? "bg-white font-medium text-tinta shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_1px_var(--color-borda)]" : "text-neutral-600 hover:bg-black/[0.04] hover:text-tinta"}`}>
              <Icone d={i.d} className={ativo ? "text-tinta" : "text-suave"} />
              <span className="flex-1">{i.rotulo}</span>
              {i.href === "/alertas" && p.falhas > 0 && (
                <span className="rounded-md bg-red-50 px-1.5 text-xs font-medium tabular-nums text-red-700 ring-1 ring-inset ring-red-600/15">{p.falhas}<span className="sr-only"> alertas com falha</span></span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex flex-col gap-1 rounded-lg border border-borda bg-white p-3">
          <div className="flex items-center gap-2 text-[13px] font-medium">
            <span className="relative flex size-2" aria-hidden="true">
              {p.checagem.ok && <span className="absolute inset-0 animate-ping rounded-full bg-green-500/60 [animation-duration:2s] motion-reduce:hidden" />}
              <span className={`relative size-2 rounded-full ${p.checagem.ok ? "bg-green-500" : "bg-amber-500"}`} />
            </span>
            Checagem diária
          </div>
          <div className="text-xs leading-relaxed text-suave">{p.checagem.texto}</div>
        </div>
        <div className="flex items-center gap-2.5 border-t border-borda px-1 pt-3">
          <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-full bg-neutral-200 text-xs font-semibold text-neutral-700">{iniciais(p.nome)}</span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{p.nome}</span>
            <span className="truncate text-xs text-suave">{p.oab} · {p.papel === "admin" ? "Admin" : "Advogado"}</span>
          </div>
          <form action="/auth/sair" method="post">
            <button aria-label="Sair" title="Sair" className="btn btn-fantasma size-11 px-0 lg:size-9">
              <Icone d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function MenuMobile(p: Props) {
  const gaveta = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // ao virar desktop (rotação/resize) a gaveta some via CSS, mas o modal continuaria travando a página
    const desktop = matchMedia("(min-width: 1024px)");
    const fechar = () => desktop.matches && gaveta.current?.close();
    desktop.addEventListener("change", fechar);
    return () => desktop.removeEventListener("change", fechar);
  }, []);
  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-borda bg-white/90 px-4 backdrop-blur lg:hidden">
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-md bg-preto text-[11px] text-white">{iniciais(p.escritorio || "Andamento")}</span>
          Andamento
        </span>
        <button type="button" onClick={() => gaveta.current?.showModal()}
          aria-label={p.falhas > 0 ? `Abrir menu (${p.falhas} alertas com falha)` : "Abrir menu"}
          className="btn btn-fantasma relative -mr-2 size-11 px-0">
          <Icone d="M4 7h16M4 12h16M4 17h16" tamanho={20} />
          {p.falhas > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-red-500" aria-hidden="true" />}
        </button>
      </header>
      {/* fecha ao clicar no fundo ou em qualquer link (inclusive o da página atual) */}
      <dialog ref={gaveta} aria-label="Menu" className="gaveta lg:hidden"
        onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) e.currentTarget.close(); }}>
        <button type="button" onClick={() => gaveta.current?.close()} aria-label="Fechar menu"
          className="btn btn-fantasma absolute right-2 top-3.5 z-10 size-11 px-0">
          <Icone d="M6 6l12 12M18 6 6 18" tamanho={18} />
        </button>
        <Sidebar {...p} />
      </dialog>
    </>
  );
}
