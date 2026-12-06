import { getContexto } from '@/lib/permissoes'
import FormPerfil from './form-perfil'

export default async function PerfilPage() {
  const { perfil, user } = await getContexto()
  return (
    <main className="p-8 max-w-2xl">
      <div className="mb-5"><div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Minha conta</div><h1 className="text-2xl font-bold">Meus dados</h1></div>
      <FormPerfil id={user.id} email={user.email ?? ''} nome={perfil?.nome ?? ''} telefone={perfil?.telefone ?? ''} avatar={perfil?.avatar_url ?? null} />
    </main>
  )
}
