'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { aplicarTema } from '@/components/AplicarTema'
import { ui } from '@/lib/ui'

export default function Preferencias({ inicial, id }: { inicial: any; id: string }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [tema, setTema] = useState<string>(inicial.tema ?? 'escuro')
  const [aviso, setAviso] = useState<boolean>(inicial.aviso_aniversarios ?? true)
  const [msg, setMsg] = useState('')

  async function salvar() {
    const { error } = await supabase.from('perfis').update({ preferencias: { ...inicial, tema, aviso_aniversarios: aviso } }).eq('id', id)
    setMsg(error ? `Erro: ${error.message}` : 'Preferências salvas.')
    if (!error) { aplicarTema(tema); router.refresh() }
  }
  return (
    <div className={`${ui.card} p-6 space-y-4`}>
      <label className="block"><span className={ui.label}>Tema</span>
        <select className={ui.input} value={tema} onChange={(e) => setTema(e.target.value)}>
          <option value="sistema">Seguir o sistema</option><option value="claro">Claro</option><option value="escuro">Escuro (padrão)</option>
        </select></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={aviso} onChange={(e) => setAviso(e.target.checked)} />Mostrar aviso de aniversariantes do dia na Visão geral</label>
      <div className="flex items-center justify-end gap-3">{msg && <span className="text-sm text-slate-500">{msg}</span>}<button className={ui.btn} onClick={salvar}>Salvar</button></div>
    </div>
  )
}
