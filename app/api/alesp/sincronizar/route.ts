import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { diagnostico, sincronizarAgenda, sincronizarBase, sincronizarProposicoes } from '@/lib/alesp'

export const maxDuration = 60

// POST { modo: 'diagnostico' | 'proposicoes' | 'agenda' | 'tudo' }
// diagnóstico: só administrador. Sincronizar: quem tem permissão de editar proposições.
export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
  const { modo = 'tudo' } = await req.json().catch(() => ({}))

  const { data: ok } = await supabase.rpc('tem_permissao', { modulo: 'proposicoes', acao: 'editar' })
  const { data: adm } = await supabase.rpc('is_admin')
  if (modo === 'diagnostico' ? !adm : !ok) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  try {
    if (modo === 'diagnostico') return NextResponse.json(await diagnostico())
    const admin = createAdminClient()
    const resposta: any = {}
    if (modo === 'proposicoes' || modo === 'tudo') resposta.proposicoes = await sincronizarProposicoes(admin)
    if (modo === 'agenda' || modo === 'tudo') resposta.agenda = await sincronizarAgenda(admin)
    if (modo === 'base' || modo === 'tudo') resposta.base = await sincronizarBase(admin)
    return NextResponse.json(resposta)
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? 'Falha ao consultar a ALESP.' }, { status: 502 })
  }
}
