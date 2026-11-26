-- Fase 1: escritórios, equipe, processos, movimentações, alertas e checagem diária.
-- Regra geral: toda tabela com dados de cliente tem escritorio_id e RLS restrita ao escritório do usuário.

create table public.escritorios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cnpj text,
  plano text not null default 'piloto',
  whatsapp_padrao text,
  criado_em timestamptz not null default now()
);

create table public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  escritorio_id uuid not null references public.escritorios (id) on delete cascade,
  nome text not null,
  email text,
  oab_numero text not null,
  oab_uf char(2) not null,
  papel text not null default 'advogado' check (papel in ('admin', 'advogado')),
  whatsapp text,
  criado_em timestamptz not null default now(),
  unique (id, escritorio_id) -- alvo da FK composta de processos.responsavel_id
);
create index on public.usuarios (escritorio_id);

create table public.convites (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios (id) on delete cascade,
  email text not null,
  papel text not null default 'advogado' check (papel in ('admin', 'advogado')),
  criado_em timestamptz not null default now(),
  aceito_em timestamptz,
  unique (escritorio_id, email)
);
create index on public.convites (lower(email)) where aceito_em is null;

create table public.processos (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios (id) on delete cascade,
  numero_cnj text not null check (numero_cnj ~ '^\d{20}$'),
  tribunal text not null,
  classe text,
  assunto text,
  orgao_julgador text,
  partes jsonb,
  cliente_nome text,
  responsavel_id uuid,
  status text not null default 'ativo' check (status in ('ativo', 'arquivado')),
  ultima_checagem timestamptz,
  ultima_movimentacao_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (escritorio_id, numero_cnj),
  -- o responsável tem de ser do mesmo escritório (o alerta vai para o WhatsApp dele)
  foreign key (responsavel_id, escritorio_id) references public.usuarios (id, escritorio_id) on delete set null (responsavel_id)
);
create index on public.processos (status, ultima_checagem nulls first);

create table public.movimentacoes (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios (id) on delete cascade,
  processo_id uuid not null references public.processos (id) on delete cascade,
  codigo int,
  nome text not null,
  data_hora timestamptz not null,
  complemento jsonb,
  resumo_ia text,
  hash text not null,
  carga_inicial boolean not null default false, -- histórico importado no cadastro: não gera alerta nem conta como novidade
  criado_em timestamptz not null default now(),
  unique (processo_id, hash)
);
create index on public.movimentacoes (processo_id, data_hora desc);
create index on public.movimentacoes (escritorio_id, criado_em desc) where not carga_inicial;

create table public.alertas (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios (id) on delete cascade,
  processo_id uuid not null references public.processos (id) on delete cascade,
  movimentacao_id uuid not null references public.movimentacoes (id) on delete cascade,
  destino text not null,
  canal text not null default 'whatsapp' check (canal in ('whatsapp', 'email')),
  status text not null default 'pendente' check (status in ('pendente', 'enviado', 'falhou')),
  tentativas int not null default 0,
  erro text,
  enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (movimentacao_id, destino)
);
create index on public.alertas (escritorio_id, criado_em desc);
create index on public.alertas (criado_em) where status = 'pendente';

create table public.sync_execucoes (
  id uuid primary key default gen_random_uuid(),
  iniciado_em timestamptz not null default now(),
  terminado_em timestamptz,
  processos_checados int not null default 0,
  novas_movimentacoes int not null default 0,
  erros jsonb not null default '[]'
);

-- Helpers de RLS (security definer para não recursar na própria RLS de usuarios)
create function public.meu_escritorio() returns uuid
language sql stable security definer set search_path = '' as $$
  select escritorio_id from public.usuarios where id = (select auth.uid())
$$;

create function public.sou_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select papel = 'admin' from public.usuarios where id = (select auth.uid())), false)
$$;

alter table public.escritorios enable row level security;
alter table public.usuarios enable row level security;
alter table public.convites enable row level security;
alter table public.processos enable row level security;
alter table public.movimentacoes enable row level security;
alter table public.alertas enable row level security;
alter table public.sync_execucoes enable row level security; -- sem políticas: só a service role (Edge Function) acessa

create policy "ver o próprio escritório" on public.escritorios for select to authenticated
  using (id = (select public.meu_escritorio()));
create policy "admin edita o escritório" on public.escritorios for update to authenticated
  using (id = (select public.meu_escritorio()) and (select public.sou_admin()));

create policy "ver a equipe" on public.usuarios for select to authenticated
  using (escritorio_id = (select public.meu_escritorio()));
create policy "editar os próprios dados" on public.usuarios for update to authenticated
  using (id = (select auth.uid()));
create policy "admin remove membro" on public.usuarios for delete to authenticated
  using (escritorio_id = (select public.meu_escritorio()) and (select public.sou_admin()) and id <> (select auth.uid()));

create policy "admin gerencia convites" on public.convites for all to authenticated
  using (escritorio_id = (select public.meu_escritorio()) and (select public.sou_admin()))
  with check (escritorio_id = (select public.meu_escritorio()) and (select public.sou_admin()));

create policy "processos do escritório" on public.processos for select to authenticated
  using (escritorio_id = (select public.meu_escritorio()));
create policy "cadastrar processo" on public.processos for insert to authenticated
  with check (escritorio_id = (select public.meu_escritorio()));
create policy "editar processo" on public.processos for update to authenticated
  using (escritorio_id = (select public.meu_escritorio()))
  with check (escritorio_id = (select public.meu_escritorio()));

create policy "movimentações do escritório" on public.movimentacoes for select to authenticated
  using (escritorio_id = (select public.meu_escritorio()));
create policy "carga inicial" on public.movimentacoes for insert to authenticated
  with check (
    escritorio_id = (select public.meu_escritorio())
    and exists (select 1 from public.processos p where p.id = processo_id and p.escritorio_id = (select public.meu_escritorio()))
  );

create policy "alertas do escritório" on public.alertas for select to authenticated
  using (escritorio_id = (select public.meu_escritorio()));
create policy "reenviar alerta" on public.alertas for update to authenticated
  using (escritorio_id = (select public.meu_escritorio()))
  with check (escritorio_id = (select public.meu_escritorio()));

-- Colunas que o usuário pode alterar (impede trocar o próprio papel, o plano ou o escritório)
revoke update on public.usuarios, public.escritorios, public.alertas, public.processos from authenticated, anon;
grant update (nome, oab_numero, oab_uf, whatsapp) on public.usuarios to authenticated;
grant update (nome, cnpj, whatsapp_padrao) on public.escritorios to authenticated;
grant update (destino, status, tentativas, erro, enviado_em) on public.alertas to authenticated;
grant update (classe, assunto, orgao_julgador, partes, cliente_nome, responsavel_id, status, ultima_checagem, ultima_movimentacao_em) on public.processos to authenticated;

-- Primeiro acesso: cria o escritório (ou entra no escritório que convidou o e-mail) e o usuário
create function public.concluir_cadastro(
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

create function public.meu_convite() returns text
language sql stable security definer set search_path = '' as $$
  select e.nome from public.convites c join public.escritorios e on e.id = c.escritorio_id
  where lower(c.email) = lower(auth.jwt() ->> 'email') and c.aceito_em is null
  order by c.criado_em desc limit 1
$$;

-- Resumo das execuções das últimas 24 h (a checagem roda em várias rodadas de manhã)
create function public.ultima_checagem()
returns table (iniciado_em timestamptz, terminado_em timestamptz, processos_checados bigint, novas_movimentacoes bigint, erros bigint)
language sql stable security definer set search_path = '' as $$
  select min(s.iniciado_em), max(s.terminado_em), coalesce(sum(s.processos_checados), 0),
         coalesce(sum(s.novas_movimentacoes), 0), coalesce(sum(jsonb_array_length(s.erros)), 0)
  from public.sync_execucoes s
  where s.iniciado_em > now() - interval '24 hours'
$$;

revoke execute on function public.meu_escritorio, public.sou_admin, public.concluir_cadastro, public.meu_convite, public.ultima_checagem from public, anon;
grant execute on function public.meu_escritorio, public.sou_admin, public.concluir_cadastro, public.meu_convite, public.ultima_checagem to authenticated;

-- Checagem diária: a cada 10 min entre 06:00 e 06:50 (Brasília). Cada rodada pega os processos
-- ainda não checados nas últimas 20 h e reenvia alertas pendentes, então nenhuma execução estoura o tempo da Edge Function.
-- Antes de aplicar, crie no Vault: select vault.create_secret('https://<ref>.supabase.co', 'project_url');
--                                  select vault.create_secret('<mesmo valor de CRON_SECRET>', 'cron_secret');
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('sync-processos', '*/10 9 * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/sync-processos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000
  )
$$);
