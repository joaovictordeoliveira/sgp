import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Acao, Permissoes, podeEm } from '@/lib/modulos'

// Busca o usuário logado + perfil + permissões. Cacheado por requisição.
export const getContexto = cache(async () => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Duas consultas simples (sem "embed"): o embed falha se o cache de esquema do Supabase estiver desatualizado.
  const { data: perfil, error: erroPerfil } = await supabase.from('perfis').select('*').eq('id', user.id).maybeSingle()
  let permissoes: Permissoes = {}
  if (perfil?.perfil_acesso_id) {
    const { data: pa } = await supabase.from('perfis_acesso').select('permissoes').eq('id', perfil.perfil_acesso_id).maybeSingle()
    permissoes = (pa?.permissoes ?? {}) as Permissoes
  }
  const isAdmin = perfil?.papel === 'administrador'
  const ativo = perfil?.ativo !== false
  const erroDetalhe: string | null = erroPerfil?.message ?? null
  return { supabase, user, perfil, isAdmin, permissoes, ativo, erroDetalhe }
})

export type Contexto = Awaited<ReturnType<typeof getContexto>>

export function pode(ctx: Pick<Contexto, 'isAdmin' | 'permissoes'>, modulo: string, acao: Acao = 'ver') {
  return podeEm(ctx.isAdmin, ctx.permissoes, modulo, acao)
}

// Use no topo de cada página: manda para "sem acesso" se o perfil não tiver a permissão.
export async function exigir(modulo: string, acao: Acao = 'ver') {
  const ctx = await getContexto()
  if (!ctx.ativo || !pode(ctx, modulo, acao)) redirect('/dashboard/sem-acesso')
  return ctx
}

export async function exigirAdmin() {
  const ctx = await getContexto()
  if (!ctx.ativo || !ctx.isAdmin) redirect('/dashboard/sem-acesso')
  return ctx
}
