-- Corrige: column reference "ativo" is ambiguous
create or replace function public.definir_modo_campanha(ativo boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.gestor_campanha() then raise exception 'Sem permissão.'; end if;
  update mandato set modo_campanha = definir_modo_campanha.ativo where id = 1;
  if not found then raise exception 'Salve o Perfil do Mandato antes.'; end if;
  insert into logs_auditoria (usuario_id, usuario_nome, tabela, acao, dados_depois) select auth.uid(), nome, 'mandato', case when definir_modo_campanha.ativo then 'ATIVOU MODO CAMPANHA' else 'DESATIVOU MODO CAMPANHA' end, jsonb_build_object('modo_campanha', definir_modo_campanha.ativo) from perfis where id = auth.uid();
end $$;

