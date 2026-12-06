-- ============================================================
-- Dá acesso TOTAL (administrador) à conta admin@admin.com.
-- Rode no SQL Editor do Supabase (ele ignora a RLS), DEPOIS do banco-completo.sql.
-- A conta precisa já existir em Authentication → Users (se não existir, crie lá primeiro).
-- Para outro e-mail, troque o valor em "email_alvo".
-- ============================================================
with alvo as (select 'admin@admin.com'::text as email_alvo)
insert into perfis (id, nome, email, papel, ativo)
select u.id, coalesce(u.raw_user_meta_data->>'nome', 'Administrador'), u.email, 'administrador', true
from auth.users u, alvo
where lower(u.email) = lower(alvo.email_alvo)
on conflict (id) do update set papel = 'administrador', ativo = true;

-- conferência: deve listar a conta com papel = administrador e ativo = true
select id, nome, email, papel, ativo from perfis where lower(email) = 'admin@admin.com';
