import { describe, expect, it } from "vitest";
import { formatarCNJ, tribunalDoCNJ, validarCNJ } from "./cnj.ts";

describe("validarCNJ", () => {
  it.each([
    ["1002345-39.2025.8.26.0100", "tjsp"],
    ["08045121420258190001", "tjrj"],
    ["1000112-63.2025.5.02.0011", "trt2"],
    ["5011234-28.2025.4.03.6100", "trf3"],
    ["0600123-74.2024.6.26.0001", "tre-sp"],
    ["0700456-60.2025.8.07.0001", "tjdft"],
    [" 1002345 39 2025 8 26 0100 ", "tjsp"],
  ])("aceita %s e identifica %s", (entrada, tribunal) => {
    expect(validarCNJ(entrada)).toEqual({ ok: true, numero: expect.stringMatching(/^\d{20}$/), tribunal });
  });

  it("recusa dígito verificador errado e informa o esperado", () => {
    const r = validarCNJ("1002345-99.2025.8.26.0100");
    expect(r).toEqual({ ok: false, motivo: "Dígito verificador não confere (esperado 39)" });
  });

  it("recusa número incompleto ou longo demais", () => {
    expect(validarCNJ("123456-12.2025.8.26").ok).toBe(false);
    expect(validarCNJ("1002345-39.2025.8.26.01000").ok).toBe(false);
    expect(validarCNJ("").ok).toBe(false);
  });

  it("recusa segmento de justiça fora do DataJud (STF, J=1)", () => {
    expect(tribunalDoCNJ("00000000020251000000")).toBeNull();
  });
});

describe("formatarCNJ", () => {
  it("formata 20 dígitos no padrão CNJ", () => {
    expect(formatarCNJ("10023453920258260100")).toBe("1002345-39.2025.8.26.0100");
  });
});
