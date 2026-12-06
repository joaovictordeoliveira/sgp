import { exigir } from '@/lib/permissoes'
import { CONFIGS } from '@/lib/crud-config'
import Crud from '@/components/Crud'

// Página padrão de um módulo de cadastro: confere a permissão "ver", busca os dados e mostra o <Crud />.
export default async function PaginaCrud({ config }: { config: keyof typeof CONFIGS }) {
  const cfg = CONFIGS[config]
  const { supabase } = await exigir(cfg.modulo, 'ver')
  const { data } = await supabase.from(cfg.tabela).select('*').order(cfg.ordem.campo, { ascending: cfg.ordem.asc })
  return (
    <main className="p-8 max-w-7xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">{cfg.trilha}</div>
        <h1 className="text-2xl font-bold">{cfg.titulo}</h1>
      </div>
      <Crud config={config as string} dadosIniciais={data ?? []} />
    </main>
  )
}
