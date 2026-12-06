import { NextRequest, NextResponse } from 'next/server'
import ExcelJS from 'exceljs'
import { createClient } from '@/lib/supabase/server'

// GET /api/proposicoes/excel?grau=Alta&tema=Igreja  → planilha das proposições prejudiciais.
// Usa a sessão do usuário: a RLS do banco decide o que ele pode ver.
export async function GET(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })

  const grau = req.nextUrl.searchParams.get('grau') ?? ''
  const tema = req.nextUrl.searchParams.get('tema') ?? ''

  let q = supabase.from('proposicoes').select('*').neq('prejudicialidade', 'Nenhuma').order('data', { ascending: false })
  if (grau) q = q.eq('prejudicialidade', grau)
  if (tema) q = q.contains('temas_prejudiciais', [tema])
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Prejudiciais')
  ws.columns = [
    { header: 'Tipo', key: 'tipo', width: 16 }, { header: 'Número', key: 'numero', width: 14 },
    { header: 'Autor', key: 'autor', width: 28 }, { header: 'Ementa', key: 'ementa', width: 60 },
    { header: 'Resumo', key: 'resumo', width: 50 }, { header: 'Prejudicialidade', key: 'preju', width: 16 },
    { header: 'Temas', key: 'temas', width: 24 }, { header: 'Tramitação', key: 'tram', width: 40 },
    { header: 'Observações', key: 'obs', width: 40 },
  ]
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
  for (const p of data ?? []) {
    const hist = Array.isArray(p.tramitacao) && p.tramitacao.length ? p.tramitacao.map((t: any) => [t.data, t.texto ?? t.descricao].filter(Boolean).join(' — ')).join('\n') : ''
    ws.addRow({
      tipo: p.tipo, numero: p.numero_protocolo ?? '', autor: p.autor ?? '', ementa: p.titulo, resumo: p.resumo ?? '',
      preju: p.prejudicialidade, temas: (p.temas_prejudiciais ?? []).join(', '),
      tram: [p.etapa_atual, p.ultimo_andamento].filter(Boolean).join(' — ') || hist, obs: p.observacoes ?? '',
    })
  }
  ws.eachRow((row) => { row.alignment = { vertical: 'top', wrapText: true } })
  const buf = await wb.xlsx.writeBuffer()
  return new NextResponse(new Uint8Array(buf as any), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="proposicoes-prejudiciais.xlsx"',
    },
  })
}
