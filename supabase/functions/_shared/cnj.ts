// Número único CNJ (Res. 65/2008): NNNNNNN-DD.AAAA.J.TR.OOOO, DV por módulo 97 (ISO 7064).
// Sem imports de runtime: usado pelo Next.js (Node) e pela Edge Function (Deno).

const UF = ["", "ac", "al", "ap", "am", "ba", "ce", "df", "es", "go", "ma", "mt", "ms", "mg", "pa", "pb", "pr", "pe", "pi", "rj", "rn", "rs", "ro", "rr", "sc", "se", "sp", "to"];

export function limparNumero(entrada: string): string {
  return entrada.replace(/\D/g, "");
}

/** DV para os 18 dígitos sem DV, na ordem N(7) A(4) J(1) TR(2) O(4). */
export function calcularDV(semDV: string): string {
  const resto = BigInt(semDV + "00") % BigInt(97);
  return String(BigInt(98) - resto).padStart(2, "0");
}

/** Alias do DataJud (api_publica_<alias>) a partir do trecho J.TR, ou null se não atendido. */
export function tribunalDoCNJ(numero: string): string | null {
  const d = limparNumero(numero);
  const j = d.slice(13, 14);
  const tr = Number(d.slice(14, 16));
  const uf = UF[tr];
  switch (j) {
    case "3": return tr === 0 ? "stj" : null;
    case "4": return tr >= 1 && tr <= 6 ? `trf${tr}` : null;
    case "5": return tr === 0 ? "tst" : tr <= 24 ? `trt${tr}` : null;
    case "6": return tr === 0 ? "tse" : uf ? `tre-${uf === "df" ? "dft" : uf}` : null;
    case "7": return "stm";
    case "8": return uf ? (uf === "df" ? "tjdft" : `tj${uf}`) : null;
    case "9": return ({ 13: "tjmmg", 21: "tjmrs", 26: "tjmsp" } as Record<number, string>)[tr] ?? null;
    default: return null;
  }
}

export type ResultadoCNJ =
  | { ok: true; numero: string; tribunal: string }
  | { ok: false; motivo: string };

export function validarCNJ(entrada: string): ResultadoCNJ {
  const d = limparNumero(entrada);
  if (d.length < 20) return { ok: false, motivo: `Formato incompleto: ${d.length} de 20 dígitos` };
  if (d.length > 20) return { ok: false, motivo: `Dígitos demais: ${d.length} de 20` };
  const dv = d.slice(7, 9);
  const esperado = calcularDV(d.slice(0, 7) + d.slice(9));
  if (dv !== esperado) return { ok: false, motivo: `Dígito verificador não confere (esperado ${esperado})` };
  const tribunal = tribunalDoCNJ(d);
  if (!tribunal) return { ok: false, motivo: "Tribunal não disponível no DataJud" };
  return { ok: true, numero: d, tribunal };
}

export function formatarCNJ(numero: string): string {
  const d = limparNumero(numero);
  if (d.length !== 20) return numero;
  return `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}`;
}
