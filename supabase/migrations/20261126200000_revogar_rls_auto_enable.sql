-- Função do event trigger ensure_rls (criada pelo painel): ninguém precisa chamá-la pela API.
-- consumir_limite continua com anon de propósito: limita tentativas de login antes de haver sessão.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
