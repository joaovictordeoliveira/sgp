import { getContexto } from '@/lib/permissoes'
import SemAcesso from '@/components/SemAcesso'
import Sidebar from '@/components/Sidebar'
import AplicarTema from '@/components/AplicarTema'
import { PermissoesProvider } from '@/components/PermissoesProvider'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, perfil, isAdmin, permissoes, ativo, erroDetalhe } = await getContexto()

  if (!perfil || !ativo) return <SemAcesso email={user.email ?? ''} motivo={perfil ? 'desativada' : 'sem-perfil'} detalhe={erroDetalhe} />

  const { data: mandato } = await supabase.from('mandato').select('*').eq('id', 1).maybeSingle()
  const { data: gestor } = await supabase.rpc('gestor_campanha')

  return (
    <PermissoesProvider isAdmin={isAdmin} permissoes={permissoes}>
      <AplicarTema tema={(perfil.preferencias as any)?.tema} />
      <div className="flex min-h-screen">
        <Sidebar nomeUsuario={perfil.nome ?? user.email ?? 'Usuário'} avatarUrl={perfil.avatar_url ?? null} isAdmin={isAdmin} permissoes={permissoes}
          gabinete={{ nome: mandato?.nome_gabinete ?? null, logo: mandato?.logo_url ?? null }}
          campanha={!!mandato?.modo_campanha} gestor={!!gestor} />
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </PermissoesProvider>
  )
}
