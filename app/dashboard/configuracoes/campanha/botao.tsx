'use client'
import { createClient } from '@/lib/supabase/client'
import { ui } from '@/lib/ui'

export default function Botao({ ativo }: { ativo: boolean }) {
  async function alternar() {
    const palavra = ativo ? 'DESATIVAR' : 'ATIVAR'
    if (prompt(`Digite ${palavra} para confirmar:`) !== palavra) return
    const { error } = await createClient().rpc('definir_modo_campanha', { ativo: !ativo })
    if (error) return alert(error.message)
    location.reload()
  }
  return <button className={ui.btnSmAzul} onClick={alternar}>{ativo ? 'Desativar' : 'Ativar'} Modo Campanha</button>
}
