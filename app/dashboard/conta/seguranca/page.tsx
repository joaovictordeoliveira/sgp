import { getContexto } from '@/lib/permissoes'
import Seguranca from './seguranca'

export default async function SegurancaPage() {
  await getContexto()
  return (
    <main className="p-8 max-w-2xl">
      <div className="mb-5"><div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Minha conta</div><h1 className="text-2xl font-bold">Segurança</h1></div>
      <Seguranca />
    </main>
  )
}
