'use client'
import { createClient } from '@/lib/supabase/client'

export default function PowerBI() {
  async function salvar(form: FormData) {
    const url = String(form.get('url')).trim()
    if (url && !url.startsWith('https://app.powerbi.com/')) return alert('Use o link de incorporação do app.powerbi.com.')
    const { data, error } = await createClient().from('mandato').update({ powerbi_url: url || null }).eq('id', 1).select()
    alert(error?.message ?? (data?.length ? 'Salvo.' : 'Salve antes o Perfil do Mandato.'))
  }
  return <form action={salvar} className="flex flex-wrap gap-2 mb-4 text-sm"><input name="url" placeholder="Link de incorporação do Power BI (vazio remove)" className="border rounded-lg px-3 py-2 flex-1" /><button className="border rounded-lg px-4">Salvar Power BI</button></form>
}
