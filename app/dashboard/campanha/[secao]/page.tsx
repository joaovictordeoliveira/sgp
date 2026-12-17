import { notFound } from 'next/navigation'
import PaginaCrud from '@/components/PaginaCrud'
import { exigir } from '@/lib/permissoes'

const SECOES = { estoque: 'campanha_estoque', movimentos: 'campanha_movimentos', notas: 'campanha_notas' } as const

export default async function Page({ params }: { params: { secao: string } }) {
  const tabela = SECOES[params.secao as keyof typeof SECOES]
  const { supabase } = await exigir('campanha')
  const { data: m } = await supabase.from('mandato').select('modo_campanha').eq('id', 1).maybeSingle()
  if (!tabela || !m?.modo_campanha) notFound()
  const { data } = await supabase.from(tabela).select('*')
  const csv = data?.length ? [Object.keys(data[0]), ...data.map((d) => Object.values(d))].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`).join(';')).join('\n') : ''
  return (
    <>
      <div className="px-8 pt-4 text-sm space-y-1">
        {csv && <a className="underline" download={`${tabela}.csv`} href={`data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}`}>Baixar relatório (CSV)</a>}
        {params.secao === 'estoque' && data?.map((i) => <div key={i.id} className={Number(i.saldo) <= Number(i.minimo) ? 'text-red-600 font-semibold' : ''}>{i.nome}: saldo {i.saldo} (mínimo {i.minimo})</div>)}
        {params.secao === 'notas' && <b>Total: {(data ?? []).reduce((s, n) => s + Number(n.valor), 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b>}
      </div>
      <PaginaCrud config={tabela} />
    </>
  )
}
