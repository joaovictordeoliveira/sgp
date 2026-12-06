import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { enviarWhatsAppDetalhado, enviarSMS, enviarEmail } from '@/lib/integracoes/enviar'

export const maxDuration = 60

// POST /api/comunicacao/enviar
//  modo "campanha":   { canais, filtros:{bairro?,municipio?,tag?}, mensagem, campanhaNome, assunto? }
//  modo "individual": { canais, destino:{nome?,telefone?,email?}, mensagem, campanhaNome? }
// "{{nome}}" na mensagem vira o primeiro nome. Roda no servidor; só quem pode CRIAR em Comunicação.
// Limite de 300 contatos por clique (função de 60 s da Vercel gratuita). Tudo vai para mensagens_enviadas.
const LIMITE = 300
type Alvo = { nome: string | null; telefone: string | null; email: string | null }

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const userId = user.id // guardado fora dos closures (o TypeScript perde o "não é null" dentro de funções)
  const { data: autorizado } = await supabase.rpc('tem_permissao', { modulo: 'comunicacao', acao: 'criar' })
  if (!autorizado) return NextResponse.json({ error: 'Sem permissão para disparar mensagens.' }, { status: 403 })

  const { modo = 'campanha', canais, filtros = {}, mensagem, assunto, campanhaNome, destino } = await req.json()
  if (!Array.isArray(canais) || !canais.length || !String(mensagem ?? '').trim()) return NextResponse.json({ error: 'Informe canal e mensagem.' }, { status: 400 })
  if (modo === 'campanha' && !String(campanhaNome ?? '').trim()) return NextResponse.json({ error: 'Dê um nome à campanha.' }, { status: 400 })

  const admin = createAdminClient()
  let alvos: Alvo[] = []
  let total = 0
  if (modo === 'individual') {
    if (!destino?.telefone && !destino?.email) return NextResponse.json({ error: 'Informe telefone ou e-mail do destinatário.' }, { status: 400 })
    alvos = [{ nome: destino.nome ?? null, telefone: destino.telefone ?? null, email: destino.email ?? null }]
    total = 1
  } else {
    let q = admin.from('eleitores').select('nome, telefone, email', { count: 'exact' })
    if (filtros.bairro) q = q.eq('bairro', filtros.bairro)
    if (filtros.municipio) q = q.eq('municipio', filtros.municipio)
    if (filtros.tag) q = q.contains('tags', [filtros.tag])
    const { data, count, error } = await q.order('nome').range(0, LIMITE - 1)
    if (error) return NextResponse.json({ error: 'Erro ao buscar destinatários.' }, { status: 500 })
    alvos = data ?? []
    total = count ?? alvos.length
  }

  const nomeCamp = campanhaNome || 'Mensagem individual'
  const resultado: Record<string, { enviados: number; falhas: number }> = { whatsapp: { enviados: 0, falhas: 0 }, sms: { enviados: 0, falhas: 0 }, email: { enviados: 0, falhas: 0 } }
  const historico: any[] = []
  const texto = (a: Alvo) => String(mensagem).replace(/\{\{\s*nome\s*\}\}/gi, (a.nome ?? '').split(' ')[0] || '')

  async function enviarPara(a: Alvo) {
    const msg = texto(a)
    for (const canal of canais as string[]) {
      let r: { ok: boolean; erro?: string } | null = null
      if (canal === 'whatsapp' && a.telefone) r = await enviarWhatsAppDetalhado(a.telefone, msg)
      else if (canal === 'sms' && a.telefone) { const ok = await enviarSMS(a.telefone, msg); r = { ok, erro: ok ? undefined : 'Falha no SMS (Twilio não configurado ou recusou).' } }
      else if (canal === 'email' && a.email) { const ok = await enviarEmail(a.email, assunto || nomeCamp, msg); r = { ok, erro: ok ? undefined : 'Falha no e-mail (Resend não configurado ou recusou).' } }
      if (!r) continue
      r.ok ? resultado[canal].enviados++ : resultado[canal].falhas++
      historico.push({ canal, nome: a.nome, telefone: a.telefone, email: a.email, mensagem: msg, campanha: nomeCamp, status: r.ok ? 'enviado' : 'falha', erro: r.erro ?? null, criado_por: userId })
    }
  }
  for (let i = 0; i < alvos.length; i += 5) await Promise.all(alvos.slice(i, i + 5).map(enviarPara)) // 5 por vez

  if (historico.length) await admin.from('mensagens_enviadas').insert(historico)
  if (modo === 'campanha') await admin.from('campanhas_comunicacao').insert({ nome: nomeCamp, canais, status: 'Enviado', metricas: resultado, criado_por: userId })

  return NextResponse.json({ ok: true, totalDestinatarios: total, processados: alvos.length, truncado: total > alvos.length, resultado })
}
