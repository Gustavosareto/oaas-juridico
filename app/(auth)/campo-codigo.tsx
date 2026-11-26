"use client";

import { useState } from "react";

/** Código OTP em caixinhas, divididas ao meio por um traço.
 *  Um único input invisível por cima das caixas: colar, autopreencher e apagar funcionam nativamente. */
export function CampoCodigo({ tamanho = 6, ...props }: React.ComponentProps<"input"> & { tamanho?: number }) {
  const [valor, setValor] = useState("");
  const [foco, setFoco] = useState(false);
  const metade = Math.ceil(tamanho / 2);
  const indices = Array.from({ length: tamanho }, (_, i) => i);
  const caixa = (i: number) => (
    <span key={i} aria-hidden="true"
      className={`grid aspect-square max-w-12 flex-1 place-items-center rounded-lg border bg-white text-lg font-semibold tabular-nums transition-[border-color,box-shadow] duration-150 ${
        foco && i === Math.min(valor.length, tamanho - 1) ? "border-tinta shadow-[0_0_0_3px_rgb(0_0_0/0.08)]" : "border-borda"}`}>
      {valor[i]}
    </span>
  );
  return (
    <div className="relative flex items-center gap-2">
      {indices.slice(0, metade).map(caixa)}
      <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full bg-neutral-300" />
      {indices.slice(metade).map(caixa)}
      <input {...props} value={valor} required inputMode="numeric" autoComplete="one-time-code" maxLength={tamanho} pattern={`\\d{${tamanho}}`}
        onChange={(e) => setValor(e.target.value.replace(/\D/g, "").slice(0, tamanho))}
        onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
        className="absolute inset-0 cursor-text opacity-0" />
    </div>
  );
}
