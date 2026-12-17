import { exigirAdmin } from '@/lib/permissoes'
import MatrizPermissoes from './matriz'

export default async function PermissoesPage() {
  const { supabase } = await exigirAdmin()
  const { data } = await supabase.from('perfis_acesso').select('*').order('nome')
  return (
    <main className="p-8 max-w-6xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Configurações</div>
        <h1 className="text-2xl font-bold">Permissões e Perfis</h1>
        <p className="text-sm text-slate-500 mt-1">Marque o que cada perfil pode fazer em cada módulo. As regras valem também no banco de dados (RLS), não só na tela.</p>
      </div>
      <MatrizPermissoes perfisIniciais={data ?? []} />
    </main>
  )
}
