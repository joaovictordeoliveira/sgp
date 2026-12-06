import { exigirAdmin } from '@/lib/permissoes'
import FormMandato from './form-mandato'

export default async function MandatoPage() {
  const { supabase } = await exigirAdmin()
  const { data } = await supabase.from('mandato').select('*').eq('id', 1).maybeSingle()
  return (
    <main className="p-8 max-w-4xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Configurações</div>
        <h1 className="text-2xl font-bold">Perfil do Mandato</h1>
        <p className="text-sm text-slate-500 mt-1">Dados usados no cabeçalho e na assinatura dos ofícios (PDF) e na identificação do gabinete.</p>
      </div>
      <FormMandato inicial={data ?? {}} />
    </main>
  )
}
