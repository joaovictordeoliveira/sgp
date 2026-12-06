import { exigir } from '@/lib/permissoes'
import ProposicoesTabela from './proposicoes-tabela'

export default async function ProposicoesPage() {
  const { supabase, isAdmin } = await exigir('proposicoes')
  const { data } = await supabase.from('proposicoes').select('*').order('data', { ascending: false })
  return (
    <main className="p-8 max-w-[1400px]">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Jurídico</div>
        <h1 className="text-2xl font-bold">Proposições Legislativas</h1>
        <p className="text-sm text-slate-500 mt-1">Autoria do mandato e acompanhamento de matérias de terceiros, com sincronização diária com a ALESP.</p>
      </div>
      <ProposicoesTabela dadosIniciais={data ?? []} isAdmin={isAdmin} />
    </main>
  )
}
