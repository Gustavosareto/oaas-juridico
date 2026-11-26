-- Consulta de leis: um registro por artigo (texto de github.com/ctresb/leis), busca por texto do Postgres, sem embeddings.
-- Carga: scripts/importar-leis.ts (service role). O usuário só lê.

create table public.artigos (
  id bigint generated always as identity primary key,
  lei text not null,     -- sigla: CF, ADCT, CTB, CC, CPC, CDC, CP, CPP, CLT
  titulo text not null,  -- "Lei nº 9.503 de 23/09/1997"
  artigo text not null,  -- "Art. 230"
  texto text not null,
  fonte text not null,
  busca tsvector generated always as (to_tsvector('portuguese', texto)) stored
);
create index artigos_busca on public.artigos using gin (busca);
create index artigos_lei on public.artigos (lei);

alter table public.artigos enable row level security;
create policy "leitura" on public.artigos for select to authenticated using (true);

-- termos separados por " or " (websearch_to_tsquery); p_leis null = todas
create function public.buscar_artigos(p_termos text, p_leis text[] default null)
returns table (lei text, titulo text, artigo text, texto text, fonte text)
language sql stable set search_path = '' as $$
  select a.lei, a.titulo, a.artigo, a.texto, a.fonte
  from public.artigos a, websearch_to_tsquery('portuguese', left(p_termos, 500)) q
  where a.busca @@ q and (p_leis is null or a.lei = any(p_leis))
  order by ts_rank(a.busca, q) desc
  limit 8
$$;
revoke execute on function public.buscar_artigos from public;
grant execute on function public.buscar_artigos to authenticated;

-- rate limit das perguntas (cada uma gasta 2 chamadas de IA): mesma função, com o prefixo 'leis'
create or replace function public.consumir_limite(p_chave text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_max int;
  v_janela interval;
  v_total int;
begin
  select r.max, r.janela into v_max, v_janela from (values
    ('auth-ip',    30, interval '15 minutes'),
    ('auth-email', 10, interval '15 minutes'),
    ('whatsapp',   20, interval '1 hour'),
    ('convite',    20, interval '1 hour'),
    ('processos',  10, interval '1 hour'),
    ('leis',       60, interval '1 hour')      -- perguntas à IA, por usuário
  ) as r(prefixo, max, janela)
  where r.prefixo = split_part(p_chave, ':', 1);
  if v_max is null or length(p_chave) > 200 then raise exception 'limite desconhecido'; end if;

  insert into public.limites as l (chave) values (p_chave)
  on conflict (chave) do update set
    inicio = case when l.inicio < now() - v_janela then now() else l.inicio end,
    total  = case when l.inicio < now() - v_janela then 1 else l.total + 1 end
  returning total into v_total;
  return v_total <= v_max;
end $$;
