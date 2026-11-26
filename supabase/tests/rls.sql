-- Teste de isolamento entre escritórios. Rode no SQL Editor (ou psql) depois da migration.
-- Tudo acontece numa transação desfeita no fim: não deixa dados no banco.
-- Passou se a última linha for "RLS ok"; qualquer falha interrompe com a mensagem do caso.
begin;

insert into auth.users (id, email, aud, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@teste.invalid', 'authenticated', 'authenticated'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@teste.invalid', 'authenticated', 'authenticated');
insert into public.escritorios (id, nome) values
  ('aaaaaaaa-1111-0000-0000-000000000000', 'Escritório A'),
  ('bbbbbbbb-1111-0000-0000-000000000000', 'Escritório B');
insert into public.usuarios (id, escritorio_id, nome, oab_numero, oab_uf, papel) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000000', 'Advogada A', '1', 'SP', 'advogado'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bbbbbbbb-1111-0000-0000-000000000000', 'Advogado B', '2', 'RJ', 'admin');
insert into public.processos (escritorio_id, numero_cnj, tribunal) values
  ('aaaaaaaa-1111-0000-0000-000000000000', '10023453920258260100', 'tjsp'),
  ('bbbbbbbb-1111-0000-0000-000000000000', '08045121420258190001', 'tjrj');
insert into public.movimentacoes (escritorio_id, processo_id, nome, data_hora, hash)
  select escritorio_id, id, 'Novidade de B', now(), 'teste' from public.processos where numero_cnj = '08045121420258190001';

-- a partir daqui, as consultas rodam como a advogada A logada
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';

do $$ begin
  if (select count(*) from public.processos) <> 1 then raise exception 'FALHOU: A enxerga processos de outro escritório'; end if;
  if exists (select 1 from public.processos where tribunal = 'tjrj') then raise exception 'FALHOU: processo de B visível para A'; end if;
  if (select count(*) from public.escritorios) <> 1 then raise exception 'FALHOU: A enxerga outro escritório'; end if;
  if (select count(*) from public.usuarios) <> 1 then raise exception 'FALHOU: A enxerga a equipe de B'; end if;
  -- migration de performance: as RPCs são security invoker e seguem o RLS
  if array(select public.tribunais_do_escritorio()) <> array['tjsp'] then raise exception 'FALHOU: tribunais_do_escritorio vaza tribunal de B'; end if;
  if exists (select public.processos_com_novidade(now() - interval '1 day')) then raise exception 'FALHOU: processos_com_novidade vaza novidade de B'; end if;
end $$;

do $$ begin
  begin
    insert into public.processos (escritorio_id, numero_cnj, tribunal)
      values ('bbbbbbbb-1111-0000-0000-000000000000', '10001126320255020011', 'trt2');
    raise exception 'FALHOU: A cadastrou processo no escritório B';
  exception when insufficient_privilege then null;
  end;
end $$;

do $$ begin
  begin
    update public.usuarios set papel = 'admin' where id = auth.uid();
    raise exception 'FALHOU: A se promoveu a admin';
  exception when insufficient_privilege then null;
  end;
end $$;

do $$ begin
  begin
    update public.processos set responsavel_id = 'bbbbbbbb-0000-0000-0000-000000000002' where tribunal = 'tjsp';
    raise exception 'FALHOU: A apontou o alerta para um advogado de B';
  exception when foreign_key_violation then null;
  end;
end $$;

-- migration de segurança
do $$ begin
  begin
    insert into public.movimentacoes (escritorio_id, processo_id, nome, data_hora, hash, carga_inicial)
      values ('aaaaaaaa-1111-0000-0000-000000000000', (select id from public.processos where tribunal = 'tjsp'), 'Falsa', now(), 'x', false);
    raise exception 'FALHOU: A gravou movimentação que geraria alerta';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.processos (escritorio_id, numero_cnj, tribunal)
      values ('aaaaaaaa-1111-0000-0000-000000000000', '10001126320255020011', 'tjsp/../x');
    raise exception 'FALHOU: tribunal fora do formato aceito';
  exception when check_violation then null;
  end;
  for i in 1..10 loop
    if not public.consumir_limite('auth-email:teste@teste.invalid') then raise exception 'FALHOU: limite cortou antes da hora'; end if;
  end loop;
  if public.consumir_limite('auth-email:teste@teste.invalid') then raise exception 'FALHOU: 11ª tentativa passou do limite'; end if;
  begin
    perform public.consumir_limite('inventado:x');
    raise exception 'FALHOU: aceitou prefixo de limite desconhecido';
  exception when raise_exception then
    if sqlerrm like 'FALHOU%' then raise; end if;
  end;
end $$;

select 'RLS ok' as resultado;
rollback;
