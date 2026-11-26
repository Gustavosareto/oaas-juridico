"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

/** Botão de submit que trava e mostra progresso enquanto a server action roda (evita duplo envio).
 *  aria-disabled em vez de disabled: mantém o foco do teclado no botão durante o envio. */
export function BotaoEnviar({ enviando = "Salvando…", className = "btn btn-pri", confirmar, children, ...resto }: React.ComponentProps<"button"> & { enviando?: string; confirmar?: string }) {
  const { pending, data, action } = useFormStatus();
  const ref = useRef<HTMLButtonElement>(null);
  const [aberto, setAberto] = useState(false);
  // com dois botões no mesmo form, só o clicado (formAction ou name/value) mostra o progresso
  const meu = pending && (resto.formAction ? action === resto.formAction : !resto.name || data?.get(resto.name) === String(resto.value ?? ""));
  // "Pergunta? Detalhes" vira título + descrição
  const fim = confirmar ? confirmar.indexOf("?") + 1 || confirmar.length : 0;
  const detalhes = confirmar?.slice(fim).trim();
  return (
    <>
      <button {...resto} ref={ref} className={className} aria-disabled={pending || undefined} aria-busy={meu || undefined}
        onClick={(e) => { if (pending || confirmar) { e.preventDefault(); if (!pending) setAberto(true); } else resto.onClick?.(e); }}>
        {meu && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent [animation-duration:600ms] motion-reduce:animate-none" />}
        {meu ? enviando : children}
      </button>
      <span role="status" className="sr-only">{meu ? enviando : ""}</span>
      {confirmar && (
        <AlertDialog open={aberto} onOpenChange={setAberto}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmar.slice(0, fim)}</AlertDialogTitle>
              {detalhes && <AlertDialogDescription className="whitespace-pre-line">{detalhes}</AlertDialogDescription>}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => { setAberto(false); ref.current?.form?.requestSubmit(ref.current); }}>{children}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
