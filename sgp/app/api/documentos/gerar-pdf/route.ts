import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import { OficioPDF } from '@/lib/pdf/oficio-template'

// POST /api/documentos/gerar-pdf   body: { documentoId }
// Lê o documento com a sessão do usuário (a RLS decide se ele pode ver), gera o PDF com o texto
// editado e os dados do mandato, e salva no bucket "documentos". route.ts não aceita JSX → createElement.
export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

  const { documentoId } = await req.json()
  if (!documentoId) return NextResponse.json({ error: 'documentoId é obrigatório.' }, { status: 400 })

  const { data: pode } = await supabase.rpc('tem_permissao', { modulo: 'documentos', acao: 'editar' })
  if (!pode) return NextResponse.json({ error: 'Sem permissão para gerar PDF.' }, { status: 403 })

  const { data: doc } = await supabase.from('documentos').select('*').eq('id', documentoId).single()
  if (!doc) return NextResponse.json({ error: 'Documento não encontrado.' }, { status: 404 })
  const { data: mandato } = await supabase.from('mandato').select('*').eq('id', 1).maybeSingle()

  const [a, m, d] = String(doc.data_protocolo ?? doc.data).slice(0, 10).split('-').map(Number)
  const dataFormatada = new Date(Date.UTC(a, m - 1, d, 12)).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

  const montar = (comImagens: boolean) => React.createElement(OficioPDF, {
    tipo: doc.tipo, numero: doc.numero, destinatario: doc.destinatario, assunto: doc.assunto, dataFormatada,
    conteudo: doc.conteudo, responsavel: doc.responsavel, mandato, comImagens,
  })

  let buffer: Buffer
  try { buffer = await renderToBuffer(montar(true) as any) }
  catch { buffer = await renderToBuffer(montar(false) as any) } // imagem inacessível: gera sem brasão/assinatura

  const limpo = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const nome = `${limpo(doc.tipo)}-${limpo(doc.numero)}-${String(doc.id).slice(0, 8)}.pdf`

  const admin = createAdminClient()
  const { error } = await admin.storage.from('documentos').upload(nome, buffer, { contentType: 'application/pdf', upsert: true })
  if (error) return NextResponse.json({ error: 'Erro ao salvar o PDF: ' + error.message }, { status: 500 })
  const { data: url } = admin.storage.from('documentos').getPublicUrl(nome)
  await supabase.from('documentos').update({ arquivo_url: url.publicUrl }).eq('id', documentoId)
  return NextResponse.json({ ok: true, url: url.publicUrl })
}
