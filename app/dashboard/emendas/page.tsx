import PaginaCrud from '@/components/PaginaCrud'
import { exigir, pode } from '@/lib/permissoes'
import Importar from './importar'

const POWERBI = 'https://app.powerbi.com/view?r=eyJrIjoiNWU3NWQyOGUtZWYwNy00NDA2LWE3Y2UtOWFlMmFlN2Q4NGVkIiwidCI6IjNhNzhiMGNkLTdjOGUtNDkyOS04M2Q1LTE5MGE2Y2MwMTM2NSJ9'
const COLS = [['valor', 'Previsto'], ['empenhado', 'Empenhado'], ['liquidado', 'Liquidado'], ['pago', 'Pago']]
const brl = (v: unknown) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export default async function Page({ searchParams: s }: { searchParams: { q?: string; status?: string } }) {
  const ctx = await exigir('emendas')
  const [{ data }, { data: m }] = await Promise.all([ctx.supabase.from('emendas').select('*').order('municipio'), ctx.supabase.from('mandato').select('powerbi_url').eq('id', 1).maybeSingle()])
  const q = (s.q ?? '').toLowerCase()
  const itens = (data ?? []).filter((e) => (!s.status || e.status === s.status) && `${e.municipio} ${e.beneficiario} ${e.numero}`.toLowerCase().includes(q))
  return (
    <>
      <div className="p-4 md:p-8 pb-0 space-y-4">
        <h1 className="text-2xl font-bold">Monitoramento de Emendas Impositivas</h1>
        {<iframe title="Power BI" src={m?.powerbi_url?.startsWith('https://app.powerbi.com/') ? m.powerbi_url : POWERBI} className="w-full aspect-video rounded-xl border" allowFullScreen />}
        {pode(ctx, 'emendas', 'criar') && pode(ctx, 'emendas', 'editar') && <Importar />}
        <form className="flex flex-wrap gap-2 text-sm">
          <input name="q" defaultValue={s.q} placeholder="Município, beneficiário, número" className="border rounded-lg px-3 py-2" />
          <select name="status" defaultValue={s.status} className="border rounded-lg px-3 py-2"><option value="">Todos os status</option>{['Indicada', 'Em análise', 'Empenhada', 'Paga'].map((v) => <option key={v}>{v}</option>)}</select>
          <button className="border rounded-lg px-4">Filtrar</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead><tr><th>Município</th><th>Beneficiário</th>{COLS.map(([k, r]) => <th key={k}>{r}</th>)}<th>Status</th></tr></thead>
            <tbody>
              {itens.map((e) => <tr key={e.id} className="border-t"><td>{e.municipio}</td><td>{e.beneficiario}</td>{COLS.map(([k]) => <td key={k}>{brl(e[k])}</td>)}<td>{e.status}</td></tr>)}
              <tr className="border-t font-bold"><td colSpan={2}>Total</td>{COLS.map(([k]) => <td key={k}>{brl(itens.reduce((t, e) => t + Number(e[k] || 0), 0))}</td>)}<td /></tr>
            </tbody>
          </table>
        </div>
      </div>
      <PaginaCrud config="emendas" />
    </>
  )
}
