-- Custom Access Token Hook: o perfil vai no JWT e exigirUsuario não consulta usuarios a cada request.
-- Só exibição/UX: RLS continua decidindo acesso pelo banco (meu_escritorio, sou_admin).
create function public.custom_access_token_hook(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_usuario jsonb;
begin
  select jsonb_build_object('id', id, 'escritorio_id', escritorio_id, 'nome', nome, 'email', email,
                            'oab_numero', oab_numero, 'oab_uf', oab_uf, 'papel', papel, 'whatsapp', whatsapp)
    into v_usuario
    from public.usuarios where id = (event->>'user_id')::uuid;
  if v_usuario is null then return event; end if;
  return jsonb_set(event, '{claims,usuario}', v_usuario);
end;
$$;

revoke execute on function public.custom_access_token_hook from public, anon, authenticated;
grant execute on function public.custom_access_token_hook to supabase_auth_admin;
