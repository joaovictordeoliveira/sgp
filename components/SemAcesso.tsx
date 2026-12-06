'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

// Tela mostrada a quem está logado mas sem perfil ativo. Mostra QUAL conta está logada e permite sair.
export default function SemAcesso({ email, motivo, detalhe }: { email: string; motivo: 'sem-perfil' | 'desativada'; detalhe?: string | null }) {
  const router = useRouter()
  async function sair() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-bold mb-2">Conta sem acesso</h1>
        <p className="text-sm text-slate-500 mb-1">
          {motivo === 'desativada' ? 'Esta conta está desativada.' : 'Esta conta ainda não foi configurada no sistema (sem perfil).'} Fale com o administrador.
        </p>
        <p className="text-xs text-slate-500 mb-5">Conta logada: <b>{email}</b></p>
        {detalhe && <p className="text-[11px] text-red-700 mb-4 break-words">Detalhe técnico: {detalhe}</p>}
        <button onClick={sair} className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold px-5 py-2 rounded-lg">Sair e entrar com outra conta</button>
      </div>
    </main>
  )
}
