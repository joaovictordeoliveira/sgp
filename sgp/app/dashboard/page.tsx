import Link from 'next/link'
import { getContexto, pode } from '@/lib/permissoes'
import { buscarAniversariantes } from '@/lib/aniversarios'

const hojeBR = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) // AAAA-MM-DD
const somarDias = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const br = (iso: string) => iso.split('-').reverse().join('/')

type Alerta = { texto: string; detalhe?: string; href: string; tom: 'vermelho' | 'amarelo' | 'azul' }
const TOM = { vermelho: 'border-red-200 bg-red-50 hover:bg-red-100', amarelo: 'border-amber-200 bg-amber-50 hover:bg-amber-100', azul: 'border-blue-200 bg-blue-50 hover:bg-blue-100' }

export default async function DashboardHome() {
  const ctx = await getContexto()
  const { supabase, perfil } = ctx
  const p = (m: string) => pode(ctx, m, 'ver')
  const hoje = hojeBR()
  const em7 = somarDias(hoje, 7)

  const [abertos, andamento, concluidos, agendaHoje, agendaProx, alesp, alertasAt, comissoes, docs, altas] = await Promise.all([
    p('atendimentos') ? supabase.from('atendimentos').select('id', { count: 'exact', head: true }).eq('status', 'Aberto') : null,
    p('atendimentos') ? supabase.from('atendimentos').select('id', { count: 'exact', head: true }).eq('status', 'Em andamento') : null,
    p('atendimentos') ? supabase.from('atendimentos').select('id', { count: 'exact', head: true }).eq('status', 'Concluído') : null,
    p('agenda') ? supabase.from('eventos_agenda').select('*').eq('data', hoje).order('hora') : null,
    p('agenda') ? supabase.from('eventos_agenda').select('*').gt('data', hoje).lte('data', em7).order('data').order('hora').limit(8) : null,
    supabase.from('agenda_alesp').select('*').gte('data', hoje).lte('data', em7).order('data').order('hora').limit(8),
    p('atendimentos') ? supabase.from('atendimentos').select('id, cidadao, assunto, alerta_texto, alerta_data').eq('alerta', true).neq('status', 'Concluído').limit(10) : null,
    p('comissoes') ? supabase.from('comissoes_pareceres').select('id, comissao, ementa, prazo_fatal').not('status', 'in', '("Parecer entregue","Voto em separado","Arquivado")').lte('prazo_fatal', em7).order('prazo_fatal').limit(10) : null,
    p('documentos') ? supabase.from('documentos').select('id, assunto, prazo').in('status', ['Protocolado', 'Em análise']).not('prazo', 'is', null).lte('prazo', em7).order('prazo').limit(10) : null,
    p('proposicoes') ? supabase.from('proposicoes').select('id', { count: 'exact', head: true }).eq('prejudicialidade', 'Alta').neq('status', 'Arquivado') : null,
  ])

  const alertas: Alerta[] = []
  for (const a of alertasAt?.data ?? []) {
    const vencido = a.alerta_data && a.alerta_data < hoje
    alertas.push({ texto: `Atendimento: ${a.cidadao}`, detalhe: [a.alerta_texto ?? a.assunto, a.alerta_data && `até ${br(a.alerta_data)}`].filter(Boolean).join(' · '), href: '/dashboard/gabinete/atendimentos', tom: vencido ? 'vermelho' : 'amarelo' })
  }
  for (const c of comissoes?.data ?? []) {
    alertas.push({ texto: `Prazo fatal ${c.prazo_fatal < hoje ? 'VENCIDO' : 'em ' + br(c.prazo_fatal)} — ${c.comissao}`, detalhe: c.ementa?.slice(0, 90), href: '/dashboard/legislativo/comissoes', tom: c.prazo_fatal < hoje ? 'vermelho' : 'amarelo' })
  }
  for (const d of docs?.data ?? []) {
    alertas.push({ texto: `Documento com prazo ${d.prazo < hoje ? 'vencido' : 'em ' + br(d.prazo)}`, detalhe: d.assunto, href: '/dashboard/gabinete/documentos', tom: d.prazo < hoje ? 'vermelho' : 'amarelo' })
  }
  if ((altas?.count ?? 0) > 0) alertas.push({ texto: `${altas!.count} proposição(ões) de prejudicialidade alta em acompanhamento`, href: '/dashboard/gabinete/proposicoes', tom: 'vermelho' })

  if (p('fidelizacao') && (perfil?.preferencias as any)?.aviso_aniversarios !== false) {
    const [, m, d] = hoje.split('-').map(Number)
    const pessoas = (await buscarAniversariantes(supabase)).filter((x) => x.mes === m && x.dia === d)
    if (pessoas.length) alertas.push({ texto: `${pessoas.length} aniversariante(s) hoje`, detalhe: pessoas.slice(0, 4).map((x) => x.nome.split(' ')[0]).join(', ') + (pessoas.length > 4 ? '…' : ''), href: '/dashboard/fidelizacao', tom: 'azul' })
  }

  const kpi = (rotulo: string, valor: number | null | undefined, href: string) => (
    <Link href={href} className="bg-white p-5 rounded-xl border border-line/60 shadow-card hover:shadow-card-hover transition-base">
      <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-2">{rotulo}</div>
      <div className="font-display text-2xl font-extrabold">{valor ?? 0}</div>
    </Link>
  )

  const Lista = ({ titulo, itens, vazio }: { titulo: string; itens: { id: string; quando: string; titulo: string; sub?: string | null }[]; vazio: string }) => (
    <div className="bg-white border border-line/60 rounded-xl shadow-card overflow-hidden">
      <div className="p-4 border-b border-line font-semibold text-sm">{titulo}</div>
      <div className="p-4">
        {itens.length ? itens.map((i) => (
          <div key={i.id} className="flex gap-3 py-2.5 border-b border-paper-dim last:border-0">
            <div className="font-mono text-xs text-blue-600 w-24 shrink-0">{i.quando}</div>
            <div><div className="text-xs font-semibold">{i.titulo}</div>{i.sub && <div className="text-[11px] text-slate-500">{i.sub}</div>}</div>
          </div>
        )) : <div className="text-sm text-slate-500 py-4 text-center">{vazio}</div>}
      </div>
    </div>
  )

  const hora = (h?: string | null) => (h ? String(h).slice(0, 5) : '')

  return (
    <main className="p-8 max-w-7xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Visão geral</div>
        <h1 className="text-2xl font-bold">Resumo do mandato</h1>
      </div>

      {p('atendimentos') && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {kpi('Atendimentos abertos', abertos?.count, '/dashboard/gabinete/atendimentos')}
          {kpi('Em andamento', andamento?.count, '/dashboard/gabinete/atendimentos')}
          {kpi('Finalizados', concluidos?.count, '/dashboard/gabinete/atendimentos')}
          {kpi('Eventos hoje', agendaHoje?.data?.length, '/dashboard/gestao/agenda')}
        </div>
      )}

      <section className="mb-6">
        <h2 className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-2">Alertas</h2>
        {alertas.length ? (
          <div className="grid md:grid-cols-2 gap-2.5">
            {alertas.map((a, i) => (
              <Link key={i} href={a.href} className={`border rounded-xl p-3.5 transition-base ${TOM[a.tom]}`}>
                <div className="text-sm font-semibold">{a.texto}</div>
                {a.detalhe && <div className="text-xs text-ink-soft mt-0.5">{a.detalhe}</div>}
              </Link>
            ))}
          </div>
        ) : <div className="text-sm text-slate-500 bg-white border border-line/60 rounded-xl p-4">Nenhum alerta no momento.</div>}
      </section>

      <div className="grid lg:grid-cols-3 gap-5">
        {p('agenda') && <Lista titulo="Agenda do deputado — hoje" vazio="Nenhum evento hoje." itens={(agendaHoje?.data ?? []).map((e: any) => ({ id: e.id, quando: hora(e.hora) || 'dia todo', titulo: e.titulo, sub: e.local }))} />}
        {p('agenda') && <Lista titulo="Próximos 7 dias" vazio="Nada agendado." itens={(agendaProx?.data ?? []).map((e: any) => ({ id: e.id, quando: `${br(e.data).slice(0, 5)} ${hora(e.hora)}`, titulo: e.titulo, sub: e.local }))} />}
        <Lista titulo="Agenda da ALESP — 7 dias" vazio="Sem eventos sincronizados (a sincronização roda todo dia)." itens={(alesp.data ?? []).map((e: any) => ({ id: e.id, quando: `${br(e.data).slice(0, 5)} ${e.hora ?? ''}`, titulo: e.titulo, sub: e.local }))} />
      </div>
    </main>
  )
}
