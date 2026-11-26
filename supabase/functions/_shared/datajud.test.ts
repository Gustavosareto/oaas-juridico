import { describe, expect, it } from "vitest";
import resposta from "./fixtures/datajud-tjsp.json";
import { hashMovimento, mapearProcessos, parseDataDatajud, type ProcessoDatajud } from "./datajud.ts";

// shortcut: fixture montada no formato documentado do DataJud (a API não respondeu daqui); na Fase 0, salve uma resposta real ao lado e acrescente um caso
const docs = resposta.hits.hits.map((h) => h._source as ProcessoDatajud);

describe("parseDataDatajud", () => {
  it("lê ISO e o formato compacto (horário de Brasília)", () => {
    expect(parseDataDatajud("2025-03-12T14:20:00.000Z")).toBe("2025-03-12T14:20:00.000Z");
    expect(parseDataDatajud("20250312112000")).toBe("2025-03-12T14:20:00.000Z");
    expect(parseDataDatajud("lixo")).toBeNull();
    expect(parseDataDatajud(undefined)).toBeNull();
  });
});

describe("mapearProcessos", () => {
  it("junta os graus de um número e lê classe, assunto e órgão", async () => {
    const mapa = await mapearProcessos(docs);
    expect([...mapa.keys()]).toEqual(["10023453920258260100"]);
    const p = mapa.get("10023453920258260100")!;
    expect(p.classe).toBe("Procedimento do Juizado Especial Cível");
    expect(p.assunto).toBe("Indenização por Dano Moral");
    expect(p.orgao_julgador).toBe("2ª Vara do Juizado Especial Cível - Central");
  });

  it("não duplica a mesma movimentação vinda de dois graus e ordena por data", async () => {
    const p = (await mapearProcessos(docs)).get("10023453920258260100")!;
    // "Citação" aparece nos dois graus, em formatos de data diferentes: grava uma vez só
    expect(p.movimentacoes.map((m) => m.nome)).toEqual(["Distribuição", "Citação", "Distribuição", "Sentença publicada"]);
    expect(new Set(p.movimentacoes.map((m) => m.hash)).size).toBe(4);
  });
});

describe("hashMovimento", () => {
  it("é estável e ignora a ordem dos complementos", async () => {
    const a = await hashMovimento(26, "2025-02-10T13:30:00.000Z", "Distribuição", [{ codigo: 1 }, { codigo: 2 }]);
    const b = await hashMovimento(26, "2025-02-10T13:30:00.000Z", "Distribuição", [{ codigo: 2 }, { codigo: 1 }]);
    const c = await hashMovimento(26, "2025-02-10T13:30:01.000Z", "Distribuição", [{ codigo: 1 }, { codigo: 2 }]);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });
});
