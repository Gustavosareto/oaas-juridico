"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { BotaoEnviar } from "../../../botao-enviar";
import { atualizarProcesso, excluirProcesso } from "./actions";

const ITEM = "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-neutral-100";

/** Menu "⋯" do processo: Editar, Arquivar/Voltar a monitorar e Excluir. */
export function MenuProcesso({ id, ativo }: { id: string; ativo: boolean }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const arquivado = useSearchParams().get("arquivado");
  const pathname = usePathname();
  const router = useRouter();

  // ?arquivado=1 vem de atualizarProcesso: toast com "Desfazer", e limpa a URL para o F5 não repetir
  useEffect(() => {
    if (!arquivado) return;
    toast.success("Processo arquivado. Ele não será mais checado.", {
      id: `arquivado-${id}`, // evita toast duplicado no StrictMode
      duration: 8000,
      action: {
        label: "Desfazer",
        onClick: () => {
          const fd = new FormData();
          fd.set("id", id);
          fd.set("status", "ativo");
          // como um <form action>: o redirect da action vira navegação (e o toast de sucesso); erro real cai no error.tsx
          startTransition(() => atualizarProcesso(fd));
        },
      },
    });
    router.replace(pathname, { scroll: false });
  }, [arquivado, id, pathname, router]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => { if (!raiz.current?.contains(e.target as Node) && !document.querySelector("[role=alertdialog]")) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", esc); };
  }, [aberto]);

  const editar = () => {
    setAberto(false);
    const campo = document.getElementById("cliente_nome");
    campo?.scrollIntoView({ block: "center", behavior: "smooth" });
    campo?.focus({ preventScroll: true });
  };

  return (
    <div ref={raiz} className="relative">
      <button type="button" className="btn btn-sec px-2" aria-label="Mais ações" aria-haspopup="menu" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
      </button>
      {aberto && (
        <div role="menu" className="card absolute right-0 top-full z-20 mt-1 flex w-48 flex-col p-1 shadow-lg">
          <button type="button" role="menuitem" className={ITEM} onClick={editar}>Editar</button>
          <form action={atualizarProcesso}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="status" value={ativo ? "arquivado" : "ativo"} />
            <BotaoEnviar role="menuitem" className={ITEM} enviando={ativo ? "Arquivando…" : "Reativando…"}>{ativo ? "Arquivar" : "Voltar a monitorar"}</BotaoEnviar>
          </form>
          <form action={excluirProcesso}>
            <input type="hidden" name="id" value={id} />
            <BotaoEnviar role="menuitem" className={`${ITEM} text-red-600 hover:bg-red-50`} enviando="Excluindo…"
              confirmar={"Excluir este processo de vez? As movimentações e alertas dele também serão apagados e não dá para desfazer.\n\nSe só quer parar de acompanhar, use Arquivar."}>
              Excluir
            </BotaoEnviar>
          </form>
        </div>
      )}
    </div>
  );
}
