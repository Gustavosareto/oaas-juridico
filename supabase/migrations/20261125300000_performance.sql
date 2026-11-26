-- listagem de processos: RLS (escritorio_id) + aba de status + ordem por última movimentação
create index on public.processos (escritorio_id, status, ultima_movimentacao_em desc nulls last);
create index on public.processos (responsavel_id);
-- alertas na página do processo e contagens por status (layout, dashboard, aba Alertas)
create index on public.alertas (processo_id, criado_em desc);
create index on public.alertas (escritorio_id, status);

-- security invoker (padrão): o RLS do escritório continua valendo; o DISTINCT sai do JS e evita baixar milhares de linhas
create function public.tribunais_do_escritorio() returns setof text
language sql stable set search_path = '' as $$
  select distinct tribunal from public.processos order by 1
$$;

create function public.processos_com_novidade(p_desde timestamptz) returns setof uuid
language sql stable set search_path = '' as $$
  select distinct processo_id from public.movimentacoes where not carga_inicial and criado_em >= p_desde
$$;

revoke execute on function public.tribunais_do_escritorio, public.processos_com_novidade from public, anon;
grant execute on function public.tribunais_do_escritorio, public.processos_com_novidade to authenticated;
