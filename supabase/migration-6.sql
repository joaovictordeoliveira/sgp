-- SGP v3: base ALESP, emendas (execução), Power BI e Modo Campanha. Idempotente.
alter table mandato add column if not exists powerbi_url text, add column if not exists modo_campanha boolean not null default false;
alter table emendas add column if not exists empenhado numeric, add column if not exists liquidado numeric, add column if not exists pago numeric;
create table if not exists alesp_materias (alesp_id text primary key, tipo text, numero text, ano int, autor text, ementa text, palavras text, status text, status_data date, url text, atualizado_em timestamptz default now());
create table if not exists alesp_movimentacoes (id bigint generated always as identity primary key, alesp_id text not null, data date, descricao text not null, criado_em timestamptz default now(), unique (alesp_id, data, descricao));
alter table alesp_materias enable row level security; alter table alesp_movimentacoes enable row level security;
drop policy if exists sel on alesp_materias; create policy sel on alesp_materias for select to authenticated using (public.tem_permissao('proposicoes','ver'));
drop policy if exists sel on alesp_movimentacoes; create policy sel on alesp_movimentacoes for select to authenticated using (public.tem_permissao('proposicoes','ver'));

create table if not exists campanha_estoque (id uuid primary key default uuid_generate_v4(), nome text not null unique, categoria text, minimo numeric not null default 0, saldo numeric not null default 0, criado_por uuid, criado_em timestamptz default now());
create table if not exists campanha_movimentos (id uuid primary key default uuid_generate_v4(), item text not null references campanha_estoque(nome) on update cascade, tipo text not null check (tipo in ('Entrada','Saída','Transferência','Entrega')), quantidade numeric not null check (quantidade > 0), regiao text, responsavel text, data date not null default current_date, observacao text, criado_por uuid, criado_em timestamptz default now());
create table if not exists campanha_notas (id uuid primary key default uuid_generate_v4(), numero text not null, fornecedor text not null, documento text, categoria text, valor numeric not null, data date not null, anexo_url text, observacao text, criado_por uuid, criado_em timestamptz default now());

create or replace function public.campanha_saldo() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op <> 'INSERT' then raise exception 'O histórico não pode ser alterado. Lance um movimento contrário.'; end if;
  -- Transferência é interna: não muda o saldo total.
  update campanha_estoque set saldo = saldo + case new.tipo when 'Entrada' then new.quantidade when 'Transferência' then 0 else -new.quantidade end where nome = new.item;
  if (select saldo from campanha_estoque where nome = new.item) < 0 then raise exception 'Saldo insuficiente de %', new.item; end if;
  return new;
end $$;
drop trigger if exists t_saldo on campanha_movimentos;
create trigger t_saldo before insert or delete or update of tipo, quantidade on campanha_movimentos for each row execute function public.campanha_saldo();

create or replace function public.campanha_ativa() returns boolean language sql stable security definer set search_path = public as $$ select coalesce((select modo_campanha from mandato where id = 1), false) $$;
create or replace function public.gestor_campanha() returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or (public.usuario_ativo() and exists (select 1 from perfis p join perfis_acesso a on a.id = p.perfil_acesso_id where p.id = auth.uid() and a.nome = 'Chefe de Gabinete'))
$$;
create or replace function public.definir_modo_campanha(ativo boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.gestor_campanha() then raise exception 'Sem permissão.'; end if;
  update mandato set modo_campanha = definir_modo_campanha.ativo where id = 1;
  if not found then raise exception 'Salve o Perfil do Mandato antes.'; end if;
  insert into logs_auditoria (usuario_id, usuario_nome, tabela, acao, dados_depois) select auth.uid(), nome, 'mandato', case when definir_modo_campanha.ativo then 'ATIVOU MODO CAMPANHA' else 'DESATIVOU MODO CAMPANHA' end, jsonb_build_object('modo_campanha', definir_modo_campanha.ativo) from perfis where id = auth.uid();
end $$;

do $$ declare t text; begin
  foreach t in array array['campanha_estoque','campanha_movimentos','campanha_notas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists c_sel on %I; drop policy if exists c_ins on %I; drop policy if exists c_upd on %I; drop policy if exists c_del on %I', t,t,t,t);
    execute format('create policy c_sel on %I for select to authenticated using (public.campanha_ativa() and public.tem_permissao(''campanha'',''ver''))', t);
    execute format('create policy c_ins on %I for insert to authenticated with check (public.campanha_ativa() and public.tem_permissao(''campanha'',''criar''))', t);
    execute format('create policy c_upd on %I for update to authenticated using (public.campanha_ativa() and public.tem_permissao(''campanha'',''editar''))', t);
    execute format('create policy c_del on %I for delete to authenticated using (public.campanha_ativa() and public.tem_permissao(''campanha'',''excluir''))', t);
  end loop;
end $$;
