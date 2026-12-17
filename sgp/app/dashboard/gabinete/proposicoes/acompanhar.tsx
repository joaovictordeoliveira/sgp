'use client'
import { createClient } from '@/lib/supabase/client'

export default function Acompanhar({ m }: { m: any }) {
  async function seguir() {
    const db = createClient()
    const { data: ja } = await db.from('proposicoes').select('id').eq('alesp_id', m.alesp_id).limit(1)
    if (ja?.length) return alert('Já está na lista do gabinete.')
    const { error } = await db.from('proposicoes').insert({ tipo: m.tipo, titulo: `${m.tipo} ${m.numero}/${m.ano}`, resumo: m.ementa, autor: m.autor, origem: 'acompanhamento', alesp_id: m.alesp_id, criado_por: (await db.auth.getUser()).data.user?.id })
    alert(error?.message ?? 'Adicionado em "Do gabinete".')
  }
  return <button className="underline font-semibold" onClick={seguir}>Acompanhar</button>
}
