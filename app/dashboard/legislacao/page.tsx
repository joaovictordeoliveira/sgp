import { exigir, pode } from '@/lib/permissoes'
import Sincronizar from './sincronizar'

const CAMPOS = [['numero', 'Número'], ['ano', 'Ano'], ['tipo', 'Tipo (PL, Lei…)'], ['autor', 'Autor'], ['q', 'Palavras na ementa'], ['status', 'Status / tramitação']]

export default async function Page({ searchParams }: { searchParams: Record<string, string> }) {
  const ctx = await exigir('proposicoes')
  const s = searchParams
  let c = ctx.supabase.from('alesp_materias').select('*').order('ano', { ascending: false }).limit(100)
  if (s.numero) c = c.eq('numero', s.numero)
  if (Number(s.ano)) c = c.eq('ano', Number(s.ano))
  for (const [k, col] of [['tipo', 'tipo'], ['autor', 'autor'], ['q', 'ementa'], ['status', 'status']]) if (s[k]) c = c.ilike(col, `%${s[k]}%`)
  const semana = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)
  const [{ data, error }, { data: novas }] = await Promise.all([c, ctx.supabase.from('alesp_movimentacoes').select('*').gte('data', semana).order('data', { ascending: false }).limit(20)])
  return (
    <main className="p-4 md:p-8 max-w-7xl space-y-4">
      <div className="flex flex-wrap justify-between gap-2"><h1 className="text-2xl font-bold">Leis e Projetos de Lei (ALESP)</h1>{pode(ctx, 'proposicoes', 'editar') && <Sincronizar />}</div>
      {!!novas?.length && <div className="rounded-xl border border-amber-400 p-3 text-sm"><b>Movimentações nos últimos 7 dias</b>{novas.map((m) => <div key={m.id}><a className="underline" href={`https://www.al.sp.gov.br/propositura/?id=${m.alesp_id}`} target="_blank" rel="noreferrer">{m.data}</a> — {m.descricao}</div>)}</div>}
      <form className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {CAMPOS.map(([k, r]) => <input key={k} name={k} defaultValue={s[k]} placeholder={r} className="border rounded-lg px-3 py-2 text-sm" />)}
        <button className="rounded-lg bg-blue-700 text-white text-sm py-2">Buscar</button>
      </form>
      {error && <p className="text-red-600 text-sm">{error.message}</p>}
      {!data?.length && <p className="text-sm text-slate-500">Nada encontrado. Sincronize a base ou ajuste os filtros.</p>}
      {data?.map((m) => (
        <article key={m.alesp_id} className="border rounded-xl p-3 text-sm">
          <b>{m.tipo} {m.numero}/{m.ano}</b> {m.autor && <span className="text-slate-500">· {m.autor}</span>}
          <p>{m.ementa}</p>
          <p className="text-slate-500">{m.status}</p>
          {m.url && <a className="underline" href={m.url} target="_blank" rel="noreferrer">Abrir na ALESP</a>}
        </article>
      ))}
    </main>
  )
}
