'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { enviarArquivo } from '@/lib/upload'
import { ui } from '@/lib/ui'

export default function FormPerfil(p: { id: string; email: string; nome: string; telefone: string; avatar: string | null }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [nome, setNome] = useState(p.nome)
  const [telefone, setTelefone] = useState(p.telefone)
  const [avatar, setAvatar] = useState(p.avatar)
  const [msg, setMsg] = useState('')

  async function foto(file?: File | null) {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 3_000_000) return setMsg('Use uma imagem de até 3 MB.')
    try { const { url } = await enviarArquivo(supabase, 'avatars', p.id, file); setAvatar(url) } catch (e: any) { setMsg(e.message) }
  }
  async function salvar() {
    if (!nome.trim()) return setMsg('Informe seu nome.')
    const { error } = await supabase.from('perfis').update({ nome: nome.trim(), telefone: telefone || null, avatar_url: avatar }).eq('id', p.id)
    setMsg(error ? `Erro: ${error.message}` : 'Dados salvos.')
    if (!error) router.refresh()
  }
  return (
    <div className={`${ui.card} p-6 space-y-4`}>
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {avatar ? <img src={avatar} alt="Foto" className="w-16 h-16 rounded-full object-cover" /> : <div className="w-16 h-16 rounded-full bg-paper-dim flex items-center justify-center text-slate-500 font-bold">{nome.slice(0, 1).toUpperCase()}</div>}
        <input type="file" accept="image/*" className="text-xs" onChange={(e) => foto(e.target.files?.[0])} />
      </div>
      <label className="block"><span className={ui.label}>Nome</span><input className={ui.input} value={nome} onChange={(e) => setNome(e.target.value)} /></label>
      <label className="block"><span className={ui.label}>Telefone</span><input className={ui.input} value={telefone} onChange={(e) => setTelefone(e.target.value)} /></label>
      <label className="block"><span className={ui.label}>E-mail (só o administrador altera)</span><input className={`${ui.input} bg-paper-dim`} value={p.email} disabled /></label>
      <div className="flex items-center justify-end gap-3">{msg && <span className="text-sm text-slate-500">{msg}</span>}<button className={ui.btn} onClick={salvar}>Salvar</button></div>
    </div>
  )
}
