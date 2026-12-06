import { exigir } from '@/lib/permissoes'
import AtendimentosTable from './atendimentos-table'

export default async function AtendimentosPage() {
  const { supabase } = await exigir('atendimentos')
  const [{ data }, { data: equipe }] = await Promise.all([
    supabase.from('atendimentos').select('*').order('data', { ascending: false }).order('criado_em', { ascending: false }),
    supabase.from('perfis').select('id, nome').eq('ativo', true).order('nome'),
  ])
  return (
    <main className="p-8 max-w-[1400px]">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Atendimento ao Cidadão</div>
        <h1 className="text-2xl font-bold">Atendimento ao Cidadão</h1>
      </div>
      <AtendimentosTable dadosIniciais={data ?? []} equipe={equipe ?? []} />
    </main>
  )
}
