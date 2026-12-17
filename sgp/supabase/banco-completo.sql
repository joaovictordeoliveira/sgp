-- ============================================================
-- SGP — BANCO COMPLETO (idempotente)
-- Cole TUDO no SQL Editor do Supabase e clique em Run.
-- Serve para banco novo OU já existente: não apaga dados.
-- Substitui schema.sql + migration-2 a 5 (que ficam só como histórico).
--
-- ATENÇÃO (primeira execução): quem já tem conta passa a ser ADMINISTRADOR,
-- para ninguém ficar trancado. Rebaixe depois em Usuários & Equipe.
-- Depois: Authentication → Providers → Email → desligue "Allow new users to sign up".
-- ============================================================


-- ############ SCHEMA BASE ############
-- ============================================================
-- Sistema de Gerenciamento Parlamentar — Schema inicial
-- Execute isso no SQL Editor do seu projeto Supabase
-- ============================================================

-- Extensão para gerar UUIDs
create extension if not exists "uuid-ossp";

-- ---------- USUÁRIOS / PERFIS ----------
-- Complementa a tabela auth.users do Supabase com dados do gabinete
create table if not exists perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  papel text not null default 'assessor' check (papel in ('coordenador', 'assessor', 'gabinete')),
  bairro_designado text,
  meta_diaria int,
  criado_em timestamptz default now()
);

-- ---------- ELEITORES ----------
create table if not exists eleitores (
  id uuid primary key default uuid_generate_v4(),
  nome text not null,
  telefone text,
  email text,
  genero text,
  bairro text not null,
  municipio text,
  zona text,
  endereco text,
  lat double precision,
  lng double precision,
  interesse text,
  tags text[] default '{}',
  data_nascimento date,
  cpf text,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- ATENDIMENTOS ----------
create table if not exists atendimentos (
  id uuid primary key default uuid_generate_v4(),
  cidadao text not null,
  assunto text not null,
  bairro text not null,
  municipio text,
  endereco text,
  telefone text,
  email text,
  canal text default 'WhatsApp',
  status text not null default 'Aberto' check (status in ('Aberto', 'Em andamento', 'Concluído')),
  data date default current_date,
  data_nascimento date,
  cpf text,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- DOCUMENTOS / OFÍCIOS ----------
create table if not exists documentos (
  id uuid primary key default uuid_generate_v4(),
  numero text not null,
  tipo text not null check (tipo in ('Ofício', 'Requerimento', 'Indicação', 'Moção')),
  destinatario text not null,
  assunto text not null,
  status text not null default 'Protocolado' check (status in ('Rascunho', 'Protocolado', 'Em análise', 'Respondido', 'Arquivado')),
  arquivo_url text,
  data date default current_date,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- PROPOSIÇÕES LEGISLATIVAS ----------
create table if not exists proposicoes (
  id uuid primary key default uuid_generate_v4(),
  tipo text not null,
  titulo text not null,
  detalhe text,
  status text not null default 'Protocolado' check (status in ('Protocolado', 'Em comissão', 'Em votação', 'Aprovado', 'Arquivado')),
  data date default current_date,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- FINANCEIRO ----------
create table if not exists lancamentos_financeiros (
  id uuid primary key default uuid_generate_v4(),
  descricao text not null,
  categoria text not null,
  tipo text not null check (tipo in ('receita', 'despesa')),
  valor numeric(12,2) not null,
  status text default 'Pendente' check (status in ('Pago', 'Pendente')),
  data date default current_date,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- AGENDA ----------
create table if not exists eventos_agenda (
  id uuid primary key default uuid_generate_v4(),
  titulo text not null,
  data date not null,
  hora time,
  hora_fim time,
  local text,
  participantes text[] default '{}',
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- SEGMENTOS DE COMUNICAÇÃO ----------
create table if not exists segmentos (
  id uuid primary key default uuid_generate_v4(),
  nome text not null,
  filtros jsonb not null default '{}',
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- CAMPANHAS DE COMUNICAÇÃO ----------
create table if not exists campanhas_comunicacao (
  id uuid primary key default uuid_generate_v4(),
  nome text not null,
  canais text[] not null default '{}',
  segmento_id uuid references segmentos(id),
  status text default 'Rascunho' check (status in ('Rascunho', 'Agendado', 'Enviado')),
  agendado_para timestamptz,
  metricas jsonb default '{}',
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ---------- CAMPO: ROTAS E CHECK-INS ----------
create table if not exists rotas (
  id uuid primary key default uuid_generate_v4(),
  assessor_id uuid references perfis(id),
  data date default current_date,
  paradas jsonb not null default '[]',
  status text default 'Planejada' check (status in ('Planejada', 'Em andamento', 'Concluída')),
  criado_em timestamptz default now()
);

create table if not exists visitas_checkin (
  id uuid primary key default uuid_generate_v4(),
  rota_id uuid references rotas(id),
  parada_index int not null,
  lat double precision,
  lng double precision,
  horario timestamptz default now(),
  observacao text,
  sincronizado boolean default true
);

-- ---------- LOGÍSTICA DO GABINETE ----------
create table if not exists materiais_logistica (
  id uuid primary key default uuid_generate_v4(),
  nome text not null,
  categoria text,
  estoque_atual int default 0,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

create table if not exists entregas_logistica (
  id uuid primary key default uuid_generate_v4(),
  material_id uuid references materiais_logistica(id),
  material_nome text not null,
  quantidade int not null,
  bairro text not null,
  responsavel text,
  data date default current_date,
  status text not null default 'Planejada' check (status in ('Planejada', 'Em rota', 'Entregue')),
  observacao text,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

create table if not exists contratos_logistica (
  id uuid primary key default uuid_generate_v4(),
  fornecedor text not null,
  objeto text not null,
  valor numeric(12,2),
  data_inicio date,
  data_fim date,
  status text not null default 'Ativo' check (status in ('Ativo', 'Pendente', 'Encerrado')),
  observacao text,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY — protege os dados por usuário autenticado
-- ============================================================

alter table perfis enable row level security;
alter table eleitores enable row level security;
alter table atendimentos enable row level security;
alter table documentos enable row level security;
alter table proposicoes enable row level security;
alter table lancamentos_financeiros enable row level security;
alter table eventos_agenda enable row level security;
alter table segmentos enable row level security;
alter table campanhas_comunicacao enable row level security;
alter table rotas enable row level security;
alter table visitas_checkin enable row level security;
alter table materiais_logistica enable row level security;
alter table entregas_logistica enable row level security;
alter table contratos_logistica enable row level security;

-- Regra padrão: qualquer usuário autenticado do gabinete pode ler e escrever.
-- (Ajuste depois para regras por papel, ex: assessor só vê a própria rota)
-- Cria o perfil automaticamente quando um usuário se cadastra
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.perfis (id, nome, papel)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', new.email), 'assessor');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- STORAGE: bucket público para os PDFs de ofícios/requerimentos gerados
-- ============================================================
insert into storage.buckets (id, name, public)
values ('documentos', 'documentos', true)
on conflict (id) do nothing;


-- ############ MIGRAÇÃO 2 ############
-- ============================================================
-- Migração 2 — aniversário/CPF, horário final da agenda e Logística
-- Rode isso no SQL Editor do Supabase (não precisa rodar o schema.sql de novo)
-- ============================================================

-- Eleitores: data de nascimento e CPF
alter table eleitores add column if not exists data_nascimento date;
alter table eleitores add column if not exists cpf text;

-- Atendimentos: idem, para o cidadão atendido
alter table atendimentos add column if not exists data_nascimento date;
alter table atendimentos add column if not exists cpf text;

-- Agenda: horário de término do evento
alter table eventos_agenda add column if not exists hora_fim time;

-- ---------- LOGÍSTICA DO GABINETE ----------
create table if not exists materiais_logistica (
  id uuid primary key default uuid_generate_v4(),
  nome text not null,
  categoria text,
  estoque_atual int default 0,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

create table if not exists entregas_logistica (
  id uuid primary key default uuid_generate_v4(),
  material_id uuid references materiais_logistica(id),
  material_nome text not null, -- guarda o nome também, pra não depender de join
  quantidade int not null,
  bairro text not null,
  responsavel text,
  data date default current_date,
  status text not null default 'Planejada' check (status in ('Planejada', 'Em rota', 'Entregue')),
  observacao text,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

alter table materiais_logistica enable row level security;
alter table entregas_logistica enable row level security;

-- ---------- LGPD: recomendação para o CPF ----------
-- Por padrão, qualquer usuário autenticado consegue ler o CPF (mesma regra das outras tabelas).
-- Quando quiser restringir (ex: só coordenador vê CPF), me avise que ajusto a policy
-- para checar o papel do usuário em vez de "authenticated" genérico.


-- ############ MIGRAÇÃO 3 ############
-- ============================================================
-- Migração 3 — município, atendimento completo e Contratos (Logística)
-- Rode isso no SQL Editor do Supabase (depois da migration-2.sql)
-- ============================================================

-- Eleitores: município
alter table eleitores add column if not exists municipio text;

-- Atendimentos: telefone, e-mail, endereço e município
-- (cidadão, bairro, data de nascimento e CPF já existiam desde a migração anterior)
alter table atendimentos add column if not exists telefone text;
alter table atendimentos add column if not exists email text;
alter table atendimentos add column if not exists endereco text;
alter table atendimentos add column if not exists municipio text;

-- ---------- CONTRATOS (dentro do módulo de Logística) ----------
create table if not exists contratos_logistica (
  id uuid primary key default uuid_generate_v4(),
  fornecedor text not null,
  objeto text not null,
  valor numeric(12,2),
  data_inicio date,
  data_fim date,
  status text not null default 'Ativo' check (status in ('Ativo', 'Pendente', 'Encerrado')),
  observacao text,
  criado_por uuid references perfis(id),
  criado_em timestamptz default now()
);

alter table contratos_logistica enable row level security;



-- ############ MIGRAÇÃO 4 ############
-- ============================================================
-- Migração 4 — RBAC (perfis de acesso), auditoria e novos módulos
-- Rode no SQL Editor do Supabase DEPOIS das migrações 2 e 3. Depois rode a migration-5.sql.
--
-- ATENÇÃO: esta migração troca a regra "qualquer usuário logado vê tudo" por
-- "só vê o que o perfil de acesso permite". Para ninguém ficar trancado do lado de fora,
-- todos os usuários que existem hoje viram ADMINISTRADOR (só na primeira execução).
-- Depois rebaixe quem não deve ser admin em Configurações → Usuários & Equipe.
-- ============================================================

create extension if not exists "uuid-ossp";

-- ---------- 1. PERFIS DE ACESSO ----------
create table if not exists perfis_acesso (
  id uuid primary key default uuid_generate_v4(),
  nome text not null unique,
  descricao text,
  permissoes jsonb not null default '{}',
  criado_em timestamptz default now()
);

-- ---------- 2. PERFIS (usuários) ----------
alter table perfis drop constraint if exists perfis_papel_check;
alter table perfis add constraint perfis_papel_check
  check (papel in ('administrador', 'coordenador', 'assessor', 'gabinete', 'usuario'));
alter table perfis alter column papel set default 'usuario';
alter table perfis add column if not exists email text;
alter table perfis add column if not exists telefone text;
alter table perfis add column if not exists avatar_url text;
alter table perfis add column if not exists ativo boolean not null default true;
alter table perfis add column if not exists perfil_acesso_id uuid references perfis_acesso(id) on delete restrict;
alter table perfis add column if not exists preferencias jsonb not null default '{}';

update perfis p set email = u.email from auth.users u where u.id = p.id and p.email is null;
update perfis set papel = 'administrador' where not exists (select 1 from perfis where papel = 'administrador');

-- ---------- 3. NOVOS CAMPOS EM TABELAS EXISTENTES ----------
alter table atendimentos add column if not exists tags text[] default '{}';
alter table proposicoes add column if not exists numero_protocolo text;
alter table proposicoes add column if not exists texto text;
alter table proposicoes add column if not exists justificativa text;
alter table proposicoes add column if not exists comissoes text;
alter table proposicoes add column if not exists notas jsonb not null default '[]';
alter table proposicoes add column if not exists anexos jsonb not null default '[]';
alter table proposicoes add column if not exists tags text[] default '{}';
alter table lancamentos_financeiros add column if not exists fornecedor text;

-- ---------- 4. TABELAS NOVAS ----------
create table if not exists mandato (
  id int primary key default 1 check (id = 1),
  nome_gabinete text, parlamentar text, cargo text, partido text,
  logo_url text, brasao_url text,
  assinatura_nome text, assinatura_cargo text, assinatura_url text,
  atualizado_em timestamptz default now()
);
insert into mandato (id) values (1) on conflict do nothing;

create table if not exists fornecedores (
  id uuid primary key default uuid_generate_v4(),
  razao_social text not null, nome_fantasia text, cnpj text unique, categoria text,
  contato text, telefone text, email text, observacao text,
  ativo boolean not null default true,
  criado_por uuid references perfis(id), criado_em timestamptz default now()
);

create table if not exists etiquetas (
  id uuid primary key default uuid_generate_v4(),
  nome text not null unique, cor text not null default '#3E72C0',
  criado_por uuid references perfis(id), criado_em timestamptz default now()
);

create table if not exists comissoes_pareceres (
  id uuid primary key default uuid_generate_v4(),
  tipo_materia text, numero text, ementa text not null, autor text, comissao text not null,
  data_designacao date, prazo_fatal date,
  status text not null default 'Designado'
    check (status in ('Designado', 'Em elaboração', 'Parecer entregue', 'Voto em separado', 'Arquivado')),
  parecer text, voto_separado text, anexos jsonb not null default '[]',
  criado_por uuid references perfis(id), criado_em timestamptz default now()
);

create table if not exists emendas (
  id uuid primary key default uuid_generate_v4(),
  numero text, ano int, municipio text not null, beneficiario text, objeto text not null,
  valor numeric(14,2), lideranca_nome text, lideranca_telefone text,
  status text not null default 'Indicada' check (status in ('Indicada', 'Em análise', 'Empenhada', 'Paga')),
  observacao text,
  criado_por uuid references perfis(id), criado_em timestamptz default now()
);

create table if not exists imprensa_itens (
  id uuid primary key default uuid_generate_v4(),
  tipo text not null check (tipo in ('post', 'clipping', 'nota', 'discurso')),
  titulo text not null, canal text, data date default current_date, status text, url text, conteudo text,
  criado_por uuid references perfis(id), criado_em timestamptz default now()
);

create table if not exists logs_auditoria (
  id uuid primary key default uuid_generate_v4(),
  criado_em timestamptz not null default now(),
  usuario_id uuid, usuario_nome text, tabela text not null, acao text not null, registro_id text,
  dados_antes jsonb, dados_depois jsonb
);
create index if not exists idx_logs_auditoria_data on logs_auditoria (criado_em desc);

-- ---------- 5. FUNÇÕES DE PERMISSÃO ----------
-- Quem tem 2FA verificado só vale como logado se a sessão estiver em aal2.
create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;

create or replace function public.usuario_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from perfis p
    where p.id = auth.uid() and p.ativo and (p.papel = 'administrador' or p.perfil_acesso_id is not null)
  ) and public.mfa_ok()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis p where p.id = auth.uid() and p.ativo and p.papel = 'administrador')
     and public.mfa_ok()
$$;

create or replace function public.tem_permissao(modulo text, acao text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
      or (
        coalesce((
          select (pa.permissoes -> modulo ->> acao)::boolean
          from perfis p join perfis_acesso pa on pa.id = p.perfil_acesso_id
          where p.id = auth.uid() and p.ativo
        ), false)
        and public.mfa_ok()
      )
$$;

-- ---------- 6. IMPEDE ESCALAÇÃO DE PRIVILÉGIO ----------
-- Todo usuário edita o próprio perfil (nome, foto...), mas NÃO o próprio papel, perfil de acesso, status ou e-mail.
create or replace function public.proteger_campos_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.papel is distinct from old.papel
       or new.perfil_acesso_id is distinct from old.perfil_acesso_id
       or new.ativo is distinct from old.ativo
       or new.email is distinct from old.email then
      raise exception 'Apenas administradores podem alterar papel, perfil de acesso, status ou e-mail.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_proteger_perfil on perfis;
create trigger trg_proteger_perfil before update on perfis
  for each row execute function public.proteger_campos_perfil();

-- Novo usuário nasce SEM acesso (papel 'usuario', sem perfil de acesso)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome, email, papel)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', new.email), new.email, 'usuario')
  on conflict (id) do nothing;
  return new;
end $$;

-- ---------- 7. POLÍTICAS (RLS) ----------
alter table perfis_acesso enable row level security;
alter table mandato enable row level security;
alter table fornecedores enable row level security;
alter table etiquetas enable row level security;
alter table comissoes_pareceres enable row level security;
alter table emendas enable row level security;
alter table imprensa_itens enable row level security;
alter table logs_auditoria enable row level security;

-- apaga as políticas antigas ("authenticated pode tudo")
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in (
      'perfis', 'perfis_acesso', 'mandato', 'fornecedores', 'etiquetas', 'logs_auditoria',
      'eleitores', 'atendimentos', 'documentos', 'proposicoes', 'lancamentos_financeiros',
      'eventos_agenda', 'segmentos', 'campanhas_comunicacao', 'rotas', 'visitas_checkin',
      'materiais_logistica', 'entregas_logistica', 'contratos_logistica',
      'comissoes_pareceres', 'emendas', 'imprensa_itens'
    )
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- tabelas ligadas a um módulo: ver / criar / editar / excluir
do $$
declare m record;
begin
  for m in select * from (values
    ('eleitores', 'eleitores'), ('atendimentos', 'atendimentos'), ('documentos', 'documentos'),
    ('proposicoes', 'proposicoes'), ('lancamentos_financeiros', 'financeiro'),
    ('eventos_agenda', 'agenda'), ('segmentos', 'comunicacao'), ('campanhas_comunicacao', 'comunicacao'),
    ('rotas', 'campo'), ('visitas_checkin', 'campo'),
    ('materiais_logistica', 'logistica'), ('entregas_logistica', 'logistica'), ('contratos_logistica', 'logistica'),
    ('comissoes_pareceres', 'comissoes'), ('emendas', 'emendas'), ('imprensa_itens', 'imprensa'),
    ('fornecedores', 'fornecedores'), ('etiquetas', 'etiquetas')
  ) as t(tabela, modulo)
  loop
    -- fornecedores e etiquetas são lidos por vários módulos (listas de seleção)
    if m.tabela in ('fornecedores', 'etiquetas') then
      execute format('create policy "rbac_select" on public.%I for select to authenticated using (public.usuario_ativo())', m.tabela);
    else
      execute format('create policy "rbac_select" on public.%I for select to authenticated using (public.tem_permissao(%L, ''ver''))', m.tabela, m.modulo);
    end if;
    execute format('create policy "rbac_insert" on public.%I for insert to authenticated with check (public.tem_permissao(%L, ''criar''))', m.tabela, m.modulo);
    execute format('create policy "rbac_update" on public.%I for update to authenticated using (public.tem_permissao(%L, ''editar'')) with check (public.tem_permissao(%L, ''editar''))', m.tabela, m.modulo, m.modulo);
    execute format('create policy "rbac_delete" on public.%I for delete to authenticated using (public.tem_permissao(%L, ''excluir''))', m.tabela, m.modulo);
  end loop;
end $$;

create policy "perfis_select" on perfis for select to authenticated using (id = auth.uid() or public.usuario_ativo());
create policy "perfis_update" on perfis for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy "pa_select" on perfis_acesso for select to authenticated using (public.usuario_ativo());
create policy "pa_write" on perfis_acesso for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "mandato_select" on mandato for select to authenticated using (public.usuario_ativo());
create policy "mandato_write" on mandato for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- logs: só administrador lê; ninguém altera/apaga pela API (só o gatilho grava)
create policy "logs_select" on logs_auditoria for select to authenticated using (public.is_admin());

-- ---------- 8. AUDITORIA (gatilhos) — o CPF NÃO é copiado para os logs ----------
create or replace function public.registrar_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); nome text; antes jsonb; depois jsonb;
begin
  select p.nome into nome from perfis p where p.id = uid;
  if tg_op in ('UPDATE', 'DELETE') then antes := to_jsonb(old) - 'cpf'; end if;
  if tg_op in ('INSERT', 'UPDATE') then depois := to_jsonb(new) - 'cpf'; end if;
  insert into logs_auditoria (usuario_id, usuario_nome, tabela, acao, registro_id, dados_antes, dados_depois)
  values (uid, nome, tg_table_name, tg_op,
          case when tg_op = 'DELETE' then (to_jsonb(old) ->> 'id') else (to_jsonb(new) ->> 'id') end, antes, depois);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'eleitores', 'atendimentos', 'documentos', 'proposicoes', 'lancamentos_financeiros',
    'eventos_agenda', 'segmentos', 'campanhas_comunicacao', 'rotas',
    'materiais_logistica', 'entregas_logistica', 'contratos_logistica',
    'comissoes_pareceres', 'emendas', 'imprensa_itens', 'fornecedores', 'etiquetas',
    'perfis', 'perfis_acesso', 'mandato'
  ] loop
    execute format('drop trigger if exists trg_auditoria on public.%I', t);
    execute format('create trigger trg_auditoria after insert or update or delete on public.%I for each row execute function public.registrar_log()', t);
  end loop;
end $$;

-- ---------- 9. PERFIS DE ACESSO DE EXEMPLO (edite ou apague à vontade) ----------
insert into perfis_acesso (nome, descricao, permissoes) values
 ('Assessor Legislativo', 'Proposições, comissões, documentos e atendimento',
  '{"proposicoes":{"ver":true,"criar":true,"editar":true,"excluir":false},
    "comissoes":{"ver":true,"criar":true,"editar":true,"excluir":false},
    "documentos":{"ver":true,"criar":true,"editar":true,"excluir":false},
    "modelos":{"ver":true},
    "atendimentos":{"ver":true,"criar":true,"editar":true,"excluir":false},
    "agenda":{"ver":true,"criar":true,"editar":true,"excluir":false},
    "etiquetas":{"ver":true}}'),
 ('Equipe de Rua', 'Campo, base de eleitores e mapa',
  '{"campo":{"ver":true,"criar":true,"editar":true,"excluir":false},
    "eleitores":{"ver":true,"criar":true,"editar":true,"excluir":false},
    "territorio":{"ver":true},
    "agenda":{"ver":true},
    "logistica":{"ver":true},
    "etiquetas":{"ver":true}}'),
 ('Comunicação', 'Disparos, imprensa e redes sociais',
  '{"comunicacao":{"ver":true,"criar":true,"editar":true,"excluir":true},
    "imprensa":{"ver":true,"criar":true,"editar":true,"excluir":true},
    "fidelizacao":{"ver":true},
    "atendimentos":{"ver":true},
    "agenda":{"ver":true},
    "etiquetas":{"ver":true}}')
on conflict (nome) do nothing;

-- ---------- 10. STORAGE (anexos e fotos) ----------
insert into storage.buckets (id, name, public) values ('anexos', 'anexos', true), ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "sgp_storage_insert" on storage.objects;
drop policy if exists "sgp_storage_delete" on storage.objects;
create policy "sgp_storage_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('anexos', 'avatars') and public.usuario_ativo());
create policy "sgp_storage_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('anexos', 'avatars') and public.usuario_ativo());


-- ############ MIGRAÇÃO 5 ############
-- ============================================================
-- Migração 5 — especificação v2 (Jurídico, Atendimento, WhatsApp, Agenda, ALESP)
-- Rode DEPOIS da migration-4.sql.
-- ============================================================

-- ---------- Proposições (acompanhamento + autoria + ALESP) ----------
alter table proposicoes add column if not exists origem text not null default 'autoria' check (origem in ('autoria', 'acompanhamento'));
alter table proposicoes add column if not exists autor text;
alter table proposicoes add column if not exists resumo text;
alter table proposicoes add column if not exists prejudicialidade text not null default 'Nenhuma' check (prejudicialidade in ('Nenhuma', 'Baixa', 'Média', 'Alta'));
alter table proposicoes add column if not exists temas_prejudiciais text[] default '{}';
alter table proposicoes add column if not exists tramitacao jsonb not null default '[]';
alter table proposicoes add column if not exists observacoes text;
alter table proposicoes add column if not exists alesp_id text;
alter table proposicoes add column if not exists etapa_atual text;
alter table proposicoes add column if not exists ultimo_andamento text;
alter table proposicoes add column if not exists ultimo_andamento_data date;
alter table proposicoes add column if not exists alesp_sincronizado_em timestamptz;
create index if not exists idx_proposicoes_alesp_id on proposicoes (alesp_id);

-- ---------- Documentos & Ofícios ----------
alter table documentos add column if not exists responsavel text;
alter table documentos add column if not exists data_protocolo date;
alter table documentos add column if not exists prazo date;
alter table documentos add column if not exists conteudo text;
alter table documentos add column if not exists modelo_id uuid;

-- ---------- Atendimento ao cidadão ----------
alter table atendimentos add column if not exists responsavel_id uuid references perfis(id) on delete set null;
alter table atendimentos add column if not exists descricao text;
alter table atendimentos add column if not exists observacao text;
alter table atendimentos add column if not exists alerta boolean not null default false;
alter table atendimentos add column if not exists alerta_data date;
alter table atendimentos add column if not exists alerta_texto text;

-- ---------- Agenda (institucional / reunião / externa) ----------
alter table eventos_agenda add column if not exists tipo text not null default 'institucional' check (tipo in ('institucional', 'reuniao', 'externa'));
alter table eventos_agenda add column if not exists endereco text;
alter table eventos_agenda add column if not exists rota_id uuid references rotas(id) on delete set null;

-- ---------- WhatsApp do gabinete (dados NÃO secretos; o token fica na Vercel) ----------
alter table mandato add column if not exists whatsapp_numero text;
alter table mandato add column if not exists whatsapp_phone_id text;

-- ---------- Tabelas novas ----------
create table if not exists modelos_documentos (
  id uuid primary key default uuid_generate_v4(),
  titulo text not null, categoria text not null default 'Outros', conteudo text not null default '',
  ativo boolean not null default true,
  criado_por uuid references perfis(id), criado_em timestamptz default now()
);

create table if not exists modelos_mensagens (
  id uuid primary key default uuid_generate_v4(),
  titulo text not null, texto text not null,
  criado_por uuid references perfis(id), criado_em timestamptz default now()
);

create table if not exists mensagens_enviadas (
  id uuid primary key default uuid_generate_v4(),
  canal text not null, nome text, telefone text, email text, mensagem text not null, campanha text,
  status text not null default 'enviado', erro text,
  criado_por uuid references perfis(id), criado_em timestamptz not null default now()
);
create index if not exists idx_mensagens_enviadas_data on mensagens_enviadas (criado_em desc);

create table if not exists agenda_alesp (
  id uuid primary key default uuid_generate_v4(),
  ext_id text unique, titulo text not null, data date, hora text, local text, url text,
  atualizado_em timestamptz default now()
);

-- ---------- Políticas (mesmo padrão da migração 4) ----------
alter table modelos_documentos enable row level security;
alter table modelos_mensagens enable row level security;
alter table mensagens_enviadas enable row level security;
alter table agenda_alesp enable row level security;

do $$
declare r record; m record;
begin
  for r in select tablename, policyname from pg_policies where schemaname = 'public'
           and tablename in ('modelos_documentos', 'modelos_mensagens', 'mensagens_enviadas', 'agenda_alesp') loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;

  for m in select * from (values
    ('modelos_documentos', 'modelos'), ('modelos_mensagens', 'comunicacao'), ('mensagens_enviadas', 'comunicacao')
  ) as t(tabela, modulo) loop
    execute format('create policy "rbac_select" on public.%I for select to authenticated using (public.tem_permissao(%L, ''ver''))', m.tabela, m.modulo);
    if m.tabela <> 'mensagens_enviadas' then  -- o histórico só é gravado pelo servidor
      execute format('create policy "rbac_insert" on public.%I for insert to authenticated with check (public.tem_permissao(%L, ''criar''))', m.tabela, m.modulo);
      execute format('create policy "rbac_update" on public.%I for update to authenticated using (public.tem_permissao(%L, ''editar'')) with check (public.tem_permissao(%L, ''editar''))', m.tabela, m.modulo, m.modulo);
      execute format('create policy "rbac_delete" on public.%I for delete to authenticated using (public.tem_permissao(%L, ''excluir''))', m.tabela, m.modulo);
    end if;
  end loop;
end $$;

-- agenda da ALESP: quem tem acesso lê; só o servidor (service role) grava
create policy "agenda_alesp_select" on agenda_alesp for select to authenticated using (public.usuario_ativo());

do $$
declare t text;
begin
  foreach t in array array['modelos_documentos', 'modelos_mensagens'] loop
    execute format('drop trigger if exists trg_auditoria on public.%I', t);
    execute format('create trigger trg_auditoria after insert or update or delete on public.%I for each row execute function public.registrar_log()', t);
  end loop;
end $$;

-- ---------- Modelos de documentos pré-cadastrados (estruturas-base; ajuste ao padrão do gabinete) ----------
insert into modelos_documentos (titulo, categoria, conteudo)
select * from (values
 ('Ofício padrão', 'Ofícios',
  E'Senhor(a) {{destinatario}},\n\nVenho, por meio deste, tratar do seguinte assunto: {{assunto}}.\n\n{{corpo}}\n\nCerto de sua atenção, apresento protestos de estima e consideração.'),
 ('Requerimento de Informação', 'Requerimentos',
  E'Requeiro, nos termos regimentais, sejam solicitadas ao(à) {{destinatario}} as seguintes informações sobre {{assunto}}:\n\n1. {{pergunta_1}}\n2. {{pergunta_2}}\n\nJUSTIFICATIVA\n\n{{justificativa}}'),
 ('Indicação', 'Indicações',
  E'INDICO ao(à) {{destinatario}}, nos termos regimentais, que sejam adotadas as providências necessárias para {{assunto}}.\n\nJUSTIFICATIVA\n\n{{justificativa}}'),
 ('Moção', 'Moções',
  E'O Deputado que esta subscreve propõe a presente MOÇÃO de {{tipo_mocao}} a {{homenageado}}, em razão de {{assunto}}.\n\nJUSTIFICATIVA\n\n{{justificativa}}'),
 ('Projeto de Lei', 'Projetos',
  E'Artigo 1º - {{objeto}}.\n\nArtigo 2º - As despesas decorrentes da execução desta lei correrão por conta de dotações orçamentárias próprias.\n\nArtigo 3º - Esta lei entra em vigor na data de sua publicação.\n\nJUSTIFICATIVA\n\n{{justificativa}}'),
 ('Projeto de Lei Complementar', 'Projetos',
  E'Artigo 1º - {{objeto}}.\n\nArtigo 2º - Esta lei complementar entra em vigor na data de sua publicação.\n\nJUSTIFICATIVA\n\n{{justificativa}}'),
 ('Voto em Separado', 'Pareceres',
  E'VOTO EM SEPARADO\n\nProjeto: {{numero_projeto}}\nComissão: {{comissao}}\n\nI - RELATÓRIO\n\n{{relatorio}}\n\nII - VOTO\n\n{{voto}}'),
 ('Emenda', 'Emendas',
  E'EMENDA Nº ___ ao {{numero_projeto}}\n\nDê-se ao {{dispositivo}} a seguinte redação:\n\n"{{nova_redacao}}"\n\nJUSTIFICATIVA\n\n{{justificativa}}')
) as v(titulo, categoria, conteudo)
where not exists (select 1 from modelos_documentos);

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
