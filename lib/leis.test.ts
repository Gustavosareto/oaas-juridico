import { expect, test } from "vitest";
import { separarArtigos } from "./leis";

test("lei com cabeçalho YAML", () => {
  const md = `---\ntitulo: "Lei nº 9.503 de 23/09/1997"\nfonte: "https://normas.leg.br/x"\n---\n# Lei nº 9.503\n\nPreâmbulo fora de artigo.\n\n#### CAPÍTULO I\n\n**Art. 1º** O trânsito rege-se por este Código.\n\n**§ 1º** Considera-se trânsito.\n\n#### CAPÍTULO II\n\n**Art. 1.230-A.** Conduzir o veículo:\n\nI - com descarga livre;\n`;
  expect(separarArtigos(md, "CTB")).toEqual([
    { lei: "CTB", titulo: "Lei nº 9.503 de 23/09/1997", artigo: "Art. 1º", texto: "O trânsito rege-se por este Código.\n§ 1º Considera-se trânsito.", fonte: "https://normas.leg.br/x" },
    { lei: "CTB", titulo: "Lei nº 9.503 de 23/09/1997", artigo: "Art. 1.230-A", texto: "Conduzir o veículo:\nI - com descarga livre;", fonte: "https://normas.leg.br/x" },
  ]);
});

test("Constituição: fonte do blockquote e ADCT separado", () => {
  const md = `# Constituição de 1988\n\n> Fonte: [Planalto](https://planalto.gov.br/cf). Notas.\n\n## TÍTULO I\n\n**Art. 5º** Todos são iguais.\n\n# ATO DAS DISPOSIÇÕES CONSTITUCIONAIS TRANSITÓRIAS\n\n**Art. 5º.** Não se aplicam às eleições.\n`;
  const r = separarArtigos(md, "CF");
  expect(r.map((a) => [a.lei, a.artigo, a.fonte])).toEqual([["CF", "Art. 5º", "https://planalto.gov.br/cf"], ["ADCT", "Art. 5º", "https://planalto.gov.br/cf"]]);
  expect(r[0].titulo).toBe("Constituição de 1988");
});
