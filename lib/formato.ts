const fuso = { timeZone: "America/Sao_Paulo" } as const;

export const dataHora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { ...fuso, dateStyle: "short", timeStyle: "short" }) : "—";

export const data = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", fuso) : "—";

export const UFS = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];

export const tribunal =(alias: string) => alias.toUpperCase();
