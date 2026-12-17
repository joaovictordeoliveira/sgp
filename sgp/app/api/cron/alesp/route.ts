import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sincronizarAgenda, sincronizarBase, sincronizarProposicoes } from '@/lib/alesp'

export const maxDuration = 60

// Chamado pela Vercel uma vez por dia (vercel.json). Protegido por CRON_SECRET.
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
  const admin = createAdminClient()
  const out: any = {}
  try { out.proposicoes = await sincronizarProposicoes(admin) } catch (e: any) { out.proposicoes = { erro: e.message } }
  try { out.agenda = await sincronizarAgenda(admin) } catch (e: any) { out.agenda = { erro: e.message } }
  try { out.base = await sincronizarBase(admin) } catch (e: any) { out.base = { erro: e.message } }
  return NextResponse.json(out)
}
