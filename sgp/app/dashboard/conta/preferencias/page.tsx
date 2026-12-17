import { getContexto } from '@/lib/permissoes'
import Preferencias from './preferencias'

export default async function PreferenciasPage() {
  const { perfil } = await getContexto()
  return (
    <main className="p-8 max-w-2xl">
      <div className="mb-5"><div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Minha conta</div><h1 className="text-2xl font-bold">Preferências</h1></div>
      <Preferencias inicial={(perfil?.preferencias as any) ?? {}} id={perfil!.id} />
    </main>
  )
}
