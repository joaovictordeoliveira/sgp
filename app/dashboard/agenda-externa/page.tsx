import { exigir } from '@/lib/permissoes'
import AgendaExterna from './agenda-externa'

export default async function AgendaExternaPage() {
  const { supabase } = await exigir('agenda')
  const [{ data: eventos }, { data: rotas }] = await Promise.all([
    supabase.from('eventos_agenda').select('*').eq('tipo', 'externa').order('data', { ascending: true }),
    supabase.from('rotas').select('id, data, status').order('data', { ascending: false }).limit(60),
  ])
  return (
    <main className="p-8 max-w-5xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Geral</div>
        <h1 className="text-2xl font-bold">Agenda externa</h1>
        <p className="text-sm text-slate-500 mt-1">Compromissos fora do gabinete, com endereço, rota da equipe de rua e link direto para o Waze.</p>
      </div>
      <AgendaExterna iniciais={eventos ?? []} rotas={rotas ?? []} />
    </main>
  )
}
