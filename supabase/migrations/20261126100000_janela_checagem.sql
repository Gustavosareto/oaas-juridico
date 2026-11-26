-- O DataJud às vezes passa horas sobrecarregado (429 es_rejected_execution / timeout) e a janela de 50 min
-- perdia o dia inteiro. Agora tenta de 06:00 a 11:50 (Brasília); rodadas depois que tudo foi checado só consultam e saem.
select cron.alter_job((select jobid from cron.job where jobname = 'sync-processos'), schedule := '*/10 9-14 * * *');

-- Erros = os da última rodada terminada (o estado atual), não a soma das rodadas que ainda iam tentar de novo
create or replace function public.ultima_checagem()
returns table (iniciado_em timestamptz, terminado_em timestamptz, processos_checados bigint, novas_movimentacoes bigint, erros bigint)
language sql stable security definer set search_path = '' as $$
  with meus as (select p.id::text as id, p.tribunal, p.ultima_checagem from public.processos p where p.escritorio_id = (select public.meu_escritorio())),
  execs as (select s.* from public.sync_execucoes s where s.iniciado_em > now() - interval '24 hours'),
  ultima as (select e.erros from execs e where e.terminado_em is not null order by e.iniciado_em desc limit 1)
  select
    (select min(e.iniciado_em) from execs e),
    (select max(e.terminado_em) from execs e),
    (select count(*) from meus where meus.ultima_checagem > now() - interval '24 hours'),
    (select count(*) from public.movimentacoes m
      where m.escritorio_id = (select public.meu_escritorio()) and not m.carga_inicial and m.criado_em > now() - interval '24 hours'),
    (select count(*) from ultima u cross join lateral jsonb_array_elements(u.erros) x
      where x ->> 'processo_id' in (select id from meus)
         or x ->> 'tribunal' in (select tribunal from meus)
         or (x ->> 'processo_id' is null and x ->> 'tribunal' is null))
$$;
