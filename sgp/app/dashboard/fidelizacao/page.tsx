import { exigir } from '@/lib/permissoes'
import { buscarAniversariantes } from '@/lib/aniversarios'
import ListaAniversariantes from '../gabinete/aniversariantes/lista'
import CalendarioAniversarios from '../gabinete/aniversarios/calendario'
import Abas from './abas'

export default async function FidelizacaoPage() {
  const { supabase } = await exigir('fidelizacao')
  const pessoas = await buscarAniversariantes(supabase)
  return (
    <main className="p-8 max-w-6xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Comunicação</div>
        <h1 className="text-2xl font-bold">Lembretes de aniversário</h1>
        <p className="text-sm text-slate-500 mt-1">Reúne eleitores e atendimentos (sem repetir a mesma pessoa). O envio automático de parabéns roda todo dia às 8h (Brasília).</p>
      </div>
      <Abas
        hoje={<ListaAniversariantes pessoas={pessoas} />}
        calendario={<CalendarioAniversarios pessoas={pessoas} />}
      />
    </main>
  )
}
