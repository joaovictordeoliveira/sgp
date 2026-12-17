import { redirect } from 'next/navigation'
import { getContexto } from '@/lib/permissoes'
import Botao from './botao'

export default async function Page() {
  const { supabase } = await getContexto()
  const { data: gestor } = await supabase.rpc('gestor_campanha')
  if (!gestor) redirect('/dashboard/sem-acesso')
  const { data: m } = await supabase.from('mandato').select('modo_campanha').eq('id', 1).maybeSingle()
  return (
    <main className="p-8 space-y-3">
      <h1 className="text-2xl font-bold">Modo Campanha (Eleição)</h1>
      <p className="text-sm">Situação: <b>{m?.modo_campanha ? 'ATIVADO' : 'desativado'}</b>. A alteração fica registrada nos Logs.</p>
      <Botao ativo={!!m?.modo_campanha} />
    </main>
  )
}
