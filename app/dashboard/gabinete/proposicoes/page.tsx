import Link from 'next/link'
import { exigir } from '@/lib/permissoes'
import ProposicoesTabela from './proposicoes-tabela'

export default async function Page({ searchParams: s }: { searchParams: Record<string, string> }) {
  const ctx = await exigir('proposicoes')
  const alesp = s.aba === 'alesp'
  const semana = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)
  const { data } = alesp ? { data: [] } : await ctx.supabase.from('proposicoes').select('*').order('data', { ascending: false })
  const { data: novas } = alesp ? { data: [] } : await ctx.supabase.from('alesp_movimentacoes').select('*').gte('data', semana).order('data', { ascending: false }).limit(10)
  const aba = (ativa: boolean) => `px-4 py-2 rounded-lg text-sm font-semibold ${ativa ? 'bg-blue-500 text-white' : 'border'}`
  return (
    <main className="p-4 md:p-8 max-w-[1400px] space-y-4">
      <h1 className="text-2xl font-bold">Projetos e Leis</h1>
      <div className="flex gap-2">
        <Link href="/dashboard/gabinete/proposicoes" className={aba(!alesp)}>Do gabinete</Link>
        <Link href="/dashboard/gabinete/proposicoes?aba=alesp" className={aba(alesp)}>Consultar na ALESP</Link>
      </div>
      {!!novas?.length && <div className="rounded-xl border p-3 text-sm"><b>Novidades da semana</b>{novas.map((m) => <div key={m.id}><a className="underline" href={`https://www.al.sp.gov.br/propositura/?id=${m.alesp_id}`} target="_blank" rel="noreferrer">{m.data.split('-').reverse().join('/')}</a>: {m.descricao}</div>)}</div>}
      {alesp ? (
        <div className="space-y-2">
          <a className="underline text-sm" href="https://www.al.sp.gov.br/processo-legislativo/" target="_blank" rel="noreferrer">Abrir em nova aba</a>
          <iframe title="Processo Legislativo da ALESP" src="https://www.al.sp.gov.br/processo-legislativo/" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads" className="w-full h-[78vh] rounded-xl border bg-white" />
        </div>
      ) : <ProposicoesTabela dadosIniciais={data ?? []} isAdmin={ctx.isAdmin} />}
    </main>
  )
}
