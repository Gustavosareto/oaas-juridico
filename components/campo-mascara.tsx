"use client";

type Mascara = "telefone" | "cnpj" | "digitos";

const SEP_CNPJ: Record<number, string> = { 2: ".", 5: ".", 8: "/", 12: "-" };

export const formatar: Record<Mascara, (v: string) => string> = {
  digitos: (v) => v.replace(/\D/g, ""),
  telefone: (v) => {
    let d = v.replace(/\D/g, "");
    if (d.length > 11 && d.startsWith("55")) d = d.slice(2); // colado com +55
    d = d.slice(0, 11);
    if (d.length <= 2) return d && `(${d}`;
    const corte = d.length === 11 ? 7 : 6; // celular (11) 98765-4321, fixo (11) 3456-7890
    return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${d.length > corte ? "-" + d.slice(corte) : ""}`;
  },
  // CNPJ alfanumérico (Receita, jul/2026): 14 caracteres em XX.XXX.XXX/XXXX-XX
  cnpj: (v) => [...v.toUpperCase().replace(/[^\dA-Z]/g, "").slice(0, 14)].map((c, i) => (SEP_CNPJ[i] ?? "") + c).join(""),
};

const SIGNIFICATIVO: Record<Mascara, RegExp> = { digitos: /\d/, telefone: /\d/, cnpj: /[\dA-Z]/i };

// Formata enquanto digita/cola e mantém o cursor depois do mesmo caractere.
export function CampoMascara({ mascara, defaultValue, ...props }: React.ComponentProps<"input"> & { mascara: Mascara }) {
  return (
    <input
      {...props}
      defaultValue={typeof defaultValue === "string" ? formatar[mascara](defaultValue) : defaultValue}
      onInput={(e) => {
        const el = e.currentTarget;
        const novo = formatar[mascara](el.value);
        if (novo === el.value) return;
        const antes = [...el.value.slice(0, el.selectionStart ?? el.value.length)].filter((c) => SIGNIFICATIVO[mascara].test(c)).length;
        let pos = 0;
        for (let k = 0; pos < novo.length && k < antes; pos++) if (SIGNIFICATIVO[mascara].test(novo[pos])) k++;
        el.value = novo;
        el.setSelectionRange(pos, pos);
      }}
    />
  );
}
