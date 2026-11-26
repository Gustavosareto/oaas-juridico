/** Leis importadas de github.com/ctresb/leis (caminho no repositório). A sigla é a usada na busca e na resposta. */
export const LEIS = [
  { sigla: "CF", nome: "Constituição Federal", caminho: "constituicao.md" }, // o ADCT sai do mesmo arquivo com a sigla ADCT
  { sigla: "CC", nome: "Código Civil", caminho: "federal/leis-ordinarias/2002/lei-10406-2002-01-10.md" },
  { sigla: "CPC", nome: "Código de Processo Civil", caminho: "federal/leis-ordinarias/2015/lei-13105-2015-03-16.md" },
  { sigla: "CP", nome: "Código Penal", caminho: "federal/decretos-lei/1940/del-2848-1940-12-07.md" },
  { sigla: "CPP", nome: "Código de Processo Penal", caminho: "federal/decretos-lei/1941/del-3689-1941-10-03.md" },
  { sigla: "CLT", nome: "Consolidação das Leis do Trabalho", caminho: "federal/decretos-lei/1943/del-5452-1943-05-01.md" },
  { sigla: "CDC", nome: "Código de Defesa do Consumidor", caminho: "federal/leis-ordinarias/1990/lei-8078-1990-09-11.md" },
  { sigla: "CTB", nome: "Código de Trânsito Brasileiro", caminho: "federal/leis-ordinarias/1997/lei-9503-1997-09-23.md" },
] as const;

export const SIGLAS = [...LEIS.map((l) => l.sigla), "ADCT"];

export type Artigo = { lei: string; titulo: string; artigo: string; texto: string; fonte: string };

/** Quebra o Markdown de uma lei em artigos. Cabeçalho YAML (leis) ou "# título" + "> Fonte: [..](url)" (Constituição). */
export function separarArtigos(md: string, sigla: string): Artigo[] {
  const titulo = md.match(/^titulo: "(.+)"$/m)?.[1] ?? md.match(/^# (.+)$/m)?.[1] ?? sigla;
  const fonte = md.match(/^fonte: "(.+)"$/m)?.[1] ?? md.match(/^> Fonte: \[[^\]]*\]\(([^)]+)\)/m)?.[1] ?? "";
  const artigos: Artigo[] = [];
  let lei = sigla;
  let atual: Artigo | null = null;
  for (const linha of md.replace(/^---\n[\s\S]*?\n---\n/, "").split(/\r?\n/)) {
    if (linha.startsWith("#")) {
      atual = null; // título de capítulo/seção encerra o artigo
      if (/DISPOSIÇÕES CONSTITUCIONAIS TRANSITÓRIAS/i.test(linha)) lei = "ADCT";
      continue;
    }
    const m = linha.match(/^\*\*Art\.\s*([^*]+?)\*\*\s*(.*)$/);
    if (m) artigos.push(atual = { lei, titulo, artigo: `Art. ${m[1].replace(/\.$/, "")}`, texto: m[2], fonte });
    else if (atual && linha.trim()) atual.texto += "\n" + linha;
  }
  for (const a of artigos) a.texto = a.texto.replace(/\*\*/g, "").trim();
  return artigos;
}
