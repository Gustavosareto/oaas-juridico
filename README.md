# Andamento (OaaS jurídico) · Fase 1

Monitoramento de processos pelo DataJud (CNJ) com resumo por IA e alerta no WhatsApp. Next.js 15 + Supabase.

## Estrutura

- `app/(auth)`: login, cadastro e link mágico. `app/primeiro-acesso`: escritório, OAB e WhatsApp.
- `app/(app)`: painel, processos (lista, novo, detalhe), alertas e configurações.
- `supabase/functions/_shared`: CNJ, DataJud e WhatsApp, compartilhados entre o Next (via `lib/`) e a Edge Function.
- `supabase/functions/sync-processos`: checagem diária (DataJud → movimentações novas → Claude → WhatsApp).
- `supabase/migrations`: tabelas, RLS, funções e agendamento no pg_cron. `supabase/tests/rls.sql`: teste de isolamento.

## Configurar

1. Crie o projeto no Supabase na região São Paulo (`sa-east-1`).
2. Aplique a migration: `npx supabase link --project-ref <ref>` e depois `npx supabase db push`.
3. No SQL Editor, crie os segredos que o pg_cron usa:
   ```sql
   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
   select vault.create_secret('<um segredo longo e aleatório>', 'cron_secret');
   ```
4. Segredos e deploy da Edge Function:
   ```sh
   npx supabase secrets set ANTHROPIC_API_KEY=... DATAJUD_API_KEY=... ZAPI_INSTANCIA=... ZAPI_TOKEN=... ZAPI_CLIENT_TOKEN=... CRON_SECRET=<o mesmo do Vault> APP_URL=https://<seu-dominio>
   npx supabase functions deploy sync-processos --no-verify-jwt
   ```
5. Em Authentication → URL Configuration, cadastre a URL do site e `https://<seu-dominio>/auth/callback` como Redirect URL.
6. Em Authentication → Email Templates, troque o link dos modelos **Magic Link** e **Confirm signup** para:
   `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/dashboard`
   Assim o link funciona em outro aparelho e nos convites da equipe.
   Nos modelos **Magic Link** e **Reset Password**, mande só o código de 6 dígitos (`{{ .Token }}`), que a pessoa digita em `/entrar-codigo` e `/esqueci-senha`. Os textos prontos estão em `supabase/templates/`.
7. Copie `.env.example` para `.env.local`, preencha e rode `npm run dev`.

## Verificar

- `npm test`: dígito verificador e tribunal (CNJ), leitura da resposta do DataJud e bloqueio de movimentação duplicada pelo hash.
- `supabase/tests/rls.sql` no SQL Editor: deve terminar em `RLS ok`.
- Checagem manual: com 3 processos reais cadastrados, zere a checagem e chame a função:
  ```sql
  update processos set ultima_checagem = now() - interval '1 day';
  ```
  ```sh
  curl -X POST https://<ref>.supabase.co/functions/v1/sync-processos -H "x-cron-secret: <segredo>"
  ```
  Depois confira as tabelas `movimentacoes` e `sync_execucoes` e a mensagem no WhatsApp. Para simular uma novidade, apague a movimentação mais recente de um processo (`delete from movimentacoes where id = ...`), zere a checagem de novo e chame a função: ela volta como nova, com resumo e alerta.

## Limites conhecidos (MVP)

- A API pública do DataJud não traz partes nem o texto das decisões. O resumo da IA explica o tipo de movimentação, mas não o conteúdo do ato.
- A carga inicial roda dentro da server action, com até 200 números por envio.
- A checagem roda em rodadas de 10 minutos, das 06:00 às 11:50 (para sobreviver a instabilidades do DataJud), com cerca de 90 s de consultas por rodada. Com lotes de 20 números por requisição, isso cobre alguns milhares de processos por dia.
