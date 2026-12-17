import Sincronizar from '@/app/dashboard/legislacao/sincronizar'
import Acompanhar from './acompanhar'
import { pode, type Contexto } from '@/lib/permissoes'

export default async function Pesquisa({ ctx, s }: { ctx: Contexto; s: Record<string, string> }) {
  let c = ctx.supabase.from('alesp_materias').select('*').order('ano', { ascending: false }).limit(100)
  const q = (s.q ?? '').replace(/[,()%*]/g, ' ').trim()
  if (q) c = c.or(['ementa', 'autor', 'palavras', 'numero', 'status'].map((k) => `${k}.ilike.%${q}%`).join(','))
  if (s.numero) c = c.eq('numero', s.numero)
  if (Number(s.ano)) c = c.eq('ano', Number(s.ano))
  if (s.tipo) c = c.eq('tipo', s.tipo)
  const { data, error } = await c
  const campo = 'border rounded-lg px-3 py-2 text-sm'
  return (
    <div className="space-y-3">
      <form className="flex flex-wrap gap-2">
        <input type="hidden" name="aba" value="alesp" />
        <input name="q" defaultValue={s.q} placeholder="Assunto, autor, palavra ou status" className={campo + ' flex-1 min-w-[220px]'} />
        <input name="numero" defaultValue={s.numero} placeholder="Número" className={campo + ' w-28'} />
        <input name="ano" defaultValue={s.ano} placeholder="Ano" className={campo + ' w-24'} />
        <select name="tipo" defaultValue={s.tipo} className={campo}><option value="">Projetos e leis</option>{['PL', 'PLC', 'PEC', 'Lei/Norma'].map((t) => <option key={t}>{t}</option>)}</select>
        <button className="rounded-lg bg-blue-500 text-white text-sm px-5">Buscar</button>
      </form>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {pode(ctx, 'proposicoes', 'editar') && <Sincronizar />}
        <a className="underline" href="https://www.al.sp.gov.br/" target="_blank" rel="noreferrer">Site da ALESP</a>
        <a className="underline" href="https://www.al.sp.gov.br/leis/" target="_blank" rel="noreferrer">Legislação na ALESP</a>
      </div>
      {error && <p className="text-red-600 text-sm">{error.message}</p>}
      {!data?.length && <p className="text-sm text-slate-500">Nada encontrado. Sincronize com a ALESP ou mude a busca.</p>}
      {data?.map((m) => (
        <article key={m.alesp_id} className="border rounded-xl p-3 text-sm bg-white">
          <b>{m.tipo} {m.numero}/{m.ano}</b> <span className="text-slate-500">{m.autor}</span>
          <p>{m.ementa}</p>
          <p className="text-slate-500">{m.status}</p>
          <div className="flex gap-3 mt-1">
            {m.url && <a className="underline" href={m.url} target="_blank" rel="noreferrer">Abrir na ALESP</a>}
            {m.tipo !== 'Lei/Norma' && pode(ctx, 'proposicoes', 'criar') && <Acompanhar m={m} />}
          </div>
        </article>
      ))}
    </div>
  )
}
