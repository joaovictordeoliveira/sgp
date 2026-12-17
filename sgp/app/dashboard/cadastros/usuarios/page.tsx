import { exigirAdmin } from '@/lib/permissoes'
import UsuariosGestao from './usuarios-gestao'

export default async function UsuariosPage() {
  const { supabase, user } = await exigirAdmin()
  const [{ data: usuarios }, { data: perfis }] = await Promise.all([
    supabase.from('perfis').select('id, nome, email, telefone, papel, ativo, perfil_acesso_id').order('nome'),
    supabase.from('perfis_acesso').select('id, nome').order('nome'),
  ])
  return (
    <main className="p-8 max-w-6xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Configurações</div>
        <h1 className="text-2xl font-bold">Usuários & Equipe</h1>
        <p className="text-sm text-slate-500 mt-1">Conta nova nasce sem acesso: escolha um perfil de acesso (ou marque como administrador).</p>
      </div>
      <UsuariosGestao usuarios={usuarios ?? []} perfis={perfis ?? []} meuId={user.id} />
    </main>
  )
}
