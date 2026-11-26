-- Endurecimento: rate limit, validação no banco (a anon key é pública, então o PostgREST pode ser chamado sem passar pelo Next),
-- alerta não volta a "pendente" pelo usuário, convite exige e-mail confirmado e checagem sem números de outros escritórios.

-- 1. Rate limit (janela fixa). As regras ficam aqui, não no chamador: quem chama a RPC direto só consegue gastar tentativas, nunca zerar.
create table public.limites (
  chave text primary key,
  inicio timestamptz not null default now(),
  total int not null default 1
);
alter table public.limites enable row level security; -- sem políticas: só via consumir_limite

create function public.consumir_limite(p_chave text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_max int;
  v_janela interval;
  v_total int;
begin
  select r.max, r.janela into v_max, v_janela from (values
    ('auth-ip',    30, interval '15 minutes'), -- login, cadastro, códigos: por IP
    ('auth-email', 10, interval '15 minutes'), -- idem, por e-mail (código de 6 dígitos não dá para chutar)
    ('whatsapp',   20, interval '1 hour'),     -- testes e reenvios, por escritório
    ('convite',    20, interval '1 hour'),     -- e-mails de convite, por escritório
    ('processos',  10, interval '1 hour')      -- envios de até 200 números (DataJud), por usuário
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

revoke execute on function public.consumir_limite from public;
grant execute on function public.consumir_limite to anon, authenticated;

select cron.schedule('limpar-limites', '0 4 * * *', $$ delete from public.limites where inicio < now() - interval '1 day' $$);

-- 2. Validação no banco. NOT VALID: vale para toda escrita nova sem travar a migration por dado antigo.
alter table public.processos
  add constraint processos_tribunal_formato check (tribunal ~ '^[a-z0-9-]{2,12}$') not valid, -- vai na URL do DataJud
  add constraint processos_cliente_tamanho check (length(cliente_nome) <= 200) not valid;
alter table public.usuarios
  add constraint usuarios_nome_tamanho check (length(nome) between 1 and 200) not valid,
  add constraint usuarios_oab_formato check (oab_numero ~ '^\d{1,7}$' and oab_uf ~ '^[A-Z]{2}$') not valid,
  add constraint usuarios_whatsapp_formato check (whatsapp ~ '^55\d{10,11}$') not valid;
alter table public.escritorios
  add constraint escritorios_nome_tamanho check (length(nome) between 1 and 200) not valid,
  add constraint escritorios_cnpj_tamanho check (length(cnpj) <= 20) not valid,
  add constraint escritorios_whatsapp_formato check (whatsapp_padrao ~ '^55\d{10,11}$') not valid;
alter table public.convites
  add constraint convites_email_tamanho check (length(email) <= 254) not valid;

-- 3. O usuário só grava movimentação da carga inicial (a que gera alerta vem da Edge Function)
drop policy "carga inicial" on public.movimentacoes;
create policy "carga inicial" on public.movimentacoes for insert to authenticated
  with check (
    carga_inicial
    and escritorio_id = (select public.meu_escritorio())
    and exists (select 1 from public.processos p where p.id = processo_id and p.escritorio_id = (select public.meu_escritorio()))
  );

-- 4. Reenvio passa pelo Next (com rate limit): o usuário não devolve alerta para "pendente", senão a Edge Function reenviaria
drop policy "reenviar alerta" on public.alertas;
create policy "reenviar alerta" on public.alertas for update to authenticated
  using (escritorio_id = (select public.meu_escritorio()))
  with check (escritorio_id = (select public.meu_escritorio()) and status in ('enviado', 'falhou'));

-- 5. Entrar no escritório que convidou exige e-mail confirmado (senão bastaria cadastrar o e-mail convidado)
create or replace function public.concluir_cadastro(
  p_escritorio text, p_cnpj text, p_nome text, p_oab_numero text, p_oab_uf text, p_whatsapp text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text := auth.jwt() ->> 'email';
  v_convite public.convites;
  v_escritorio uuid;
begin
  if v_uid is null then raise exception 'não autenticado'; end if;
  if exists (select 1 from public.usuarios where id = v_uid) then raise exception 'cadastro já concluído'; end if;
  if coalesce(trim(p_nome), '') = '' or coalesce(trim(p_oab_numero), '') = '' or p_oab_uf !~ '^[A-Za-z]{2}$' then
    raise exception 'informe nome, número da OAB e UF';
  end if;

  select * into v_convite from public.convites
    where lower(email) = lower(v_email) and aceito_em is null
    order by criado_em desc limit 1;

  if v_convite.id is not null then
    if not exists (select 1 from auth.users u where u.id = v_uid and u.email_confirmed_at is not null) then
      raise exception 'confirme seu e-mail pelo link que enviamos antes de entrar no escritório';
    end if;
    v_escritorio := v_convite.escritorio_id;
    update public.convites set aceito_em = now() where id = v_convite.id;
  else
    if coalesce(trim(p_escritorio), '') = '' then raise exception 'informe o nome do escritório'; end if;
    insert into public.escritorios (nome, cnpj, whatsapp_padrao)
      values (trim(p_escritorio), nullif(trim(p_cnpj), ''), p_whatsapp)
      returning id into v_escritorio;
  end if;

  insert into public.usuarios (id, escritorio_id, nome, email, oab_numero, oab_uf, papel, whatsapp)
    values (v_uid, v_escritorio, trim(p_nome), v_email, trim(p_oab_numero), upper(p_oab_uf),
            coalesce(v_convite.papel, 'admin'), p_whatsapp);
  return v_escritorio;
end $$;

-- 6. Checagem: as execuções são globais; contagens e erros passam a ser só do escritório de quem pergunta
create or replace function public.ultima_checagem()
returns table (iniciado_em timestamptz, terminado_em timestamptz, processos_checados bigint, novas_movimentacoes bigint, erros bigint)
language sql stable security definer set search_path = '' as $$
  with meus as (select p.id::text as id, p.tribunal, p.ultima_checagem from public.processos p where p.escritorio_id = (select public.meu_escritorio())),
  execs as (select s.* from public.sync_execucoes s where s.iniciado_em > now() - interval '24 hours')
  select
    (select min(e.iniciado_em) from execs e),
    (select max(e.terminado_em) from execs e),
    (select count(*) from meus where meus.ultima_checagem > now() - interval '24 hours'),
    (select count(*) from public.movimentacoes m
      where m.escritorio_id = (select public.meu_escritorio()) and not m.carga_inicial and m.criado_em > now() - interval '24 hours'),
    (select count(*) from execs e cross join lateral jsonb_array_elements(e.erros) x
      where x ->> 'processo_id' in (select id from meus)
         or x ->> 'tribunal' in (select tribunal from meus)
         or (x ->> 'processo_id' is null and x ->> 'tribunal' is null))
$$;
