create policy "excluir processo" on public.processos for delete to authenticated
  using (escritorio_id = (select public.meu_escritorio()));
