"use client";

import * as React from "react";

export type FaseTypewriter = "typing" | "holding" | "deleting" | "waiting";

/** Digita cada texto, espera, apaga e passa para o próximo, em loop. */
export function useTypewriter(
  textos: string[],
  { typeMs = 50, deleteMs = 20, holdMs = 2000, gapMs = 500, enabled = true } = {},
) {
  const [i, setI] = React.useState(0);
  const [text, setText] = React.useState("");
  const [phase, setPhase] = React.useState<FaseTypewriter>("typing");

  React.useEffect(() => {
    if (!enabled || !textos.length) return;
    const alvo = textos[i % textos.length];
    const passo =
      phase === "typing" ? () => (text.length < alvo.length ? setText(alvo.slice(0, text.length + 1)) : setPhase("holding"))
      : phase === "holding" ? () => setPhase("deleting")
      : phase === "deleting" ? () => (text ? setText(text.slice(0, -1)) : setPhase("waiting"))
      : () => { setI((n) => n + 1); setPhase("typing"); };
    const t = window.setTimeout(passo, { typing: typeMs, holding: holdMs, deleting: deleteMs, waiting: gapMs }[phase]);
    return () => window.clearTimeout(t);
  }, [enabled, textos, i, text, phase, typeMs, deleteMs, holdMs, gapMs]);

  return { text, phase };
}
