// Baixa as leis de lib/leis.ts do GitHub e grava em public.artigos. Rodar de novo substitui tudo (atualiza o texto).
// Uso: node --env-file=.env.local scripts/importar-leis.ts   (precisa de SUPABASE_SERVICE_ROLE_KEY no .env.local)
import { createClient } from "@supabase/supabase-js";
import { LEIS, SIGLAS, separarArtigos, type Artigo } from "../lib/leis.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !chave) throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local");
const db = createClient(url, chave, { auth: { persistSession: false } });

const artigos: Artigo[] = [];
for (const l of LEIS) {
  const r = await fetch(`https://raw.githubusercontent.com/ctresb/leis/HEAD/${l.caminho}`);
  if (!r.ok) throw new Error(`${l.sigla}: GitHub respondeu ${r.status}`);
  const lista = separarArtigos(await r.text(), l.sigla);
  if (lista.length < 50) throw new Error(`${l.sigla}: só ${lista.length} artigos, o formato do arquivo mudou?`);
  artigos.push(...lista);
  console.log(`${l.sigla}: ${lista.length} artigos`);
}

// se falhar no meio, rode de novo: começa apagando
const { error } = await db.from("artigos").delete().in("lei", SIGLAS);
if (error) throw new Error(`Apagar: ${error.message}`);
for (let i = 0; i < artigos.length; i += 500) {
  const { error } = await db.from("artigos").insert(artigos.slice(i, i + 500));
  if (error) throw new Error(`Inserir lote ${i}: ${error.message}`);
}
console.log(`Pronto: ${artigos.length} artigos.`);
