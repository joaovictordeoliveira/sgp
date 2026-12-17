'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { enviarArquivo } from '@/lib/upload'
import { ui } from '@/lib/ui'

const TEXTOS: [string, string][] = [
  ['nome_gabinete', 'Nome do gabinete'], ['parlamentar', 'Parlamentar'], ['cargo', 'Cargo'], ['partido', 'Partido'],
  ['whatsapp_numero', 'WhatsApp do gabinete (com DDD)'], ['whatsapp_phone_id', 'ID do número na Cloud API (não é segredo)'],
  ['assinatura_nome', 'Nome na assinatura'], ['assinatura_cargo', 'Cargo na assinatura'],
]
const IMAGENS: [string, string][] = [['logo_url', 'Logo'], ['brasao_url', 'Brasão'], ['assinatura_url', 'Imagem da assinatura']]

export default function FormMandato({ inicial }: { inicial: any }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [f, setF] = useState<any>(inicial)
  const [msg, setMsg] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function subir(campo: string, file?: File | null) {
    if (!file) return
    if (!file.type.startsWith('image/')) return setMsg('Envie uma imagem (PNG ou JPG).')
    setOcupado(true)
    try { const { url } = await enviarArquivo(supabase, 'anexos', 'mandato', file); setF((x: any) => ({ ...x, [campo]: url })) }
    catch (e: any) { setMsg(e.message) } finally { setOcupado(false) }
  }

  async function salvar() {
    setOcupado(true)
    const { id, atualizado_em, ...resto } = f
    const { error } = await supabase.from('mandato').upsert({ id: 1, ...resto, atualizado_em: new Date().toISOString() })
    setOcupado(false)
    setMsg(error ? `Erro: ${error.message}` : 'Dados salvos.')
    if (!error) router.refresh()
  }

  return (
    <div className="space-y-5">
      <div className={`${ui.card} p-5 grid md:grid-cols-2 gap-3`}>
        {TEXTOS.map(([k, r]) => <label key={k}><span className={ui.label}>{r}</span><input className={ui.input} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      </div>
      <div className={`${ui.card} p-5 grid md:grid-cols-3 gap-4`}>
        {IMAGENS.map(([k, r]) => (
          <div key={k}>
            <span className={ui.label}>{r}</span>
            <div className="h-24 border border-dashed border-line rounded-lg flex items-center justify-center bg-paper mb-2 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f[k] ? <img src={f[k]} alt={r} className="max-h-full object-contain" /> : <span className="text-xs text-slate-300">sem imagem</span>}
            </div>
            <input type="file" accept="image/*" className="text-xs" onChange={(e) => subir(k, e.target.files?.[0])} />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-3">
        {msg && <span className="text-sm text-slate-500">{msg}</span>}
        <button className={ui.btn} onClick={salvar} disabled={ocupado}>{ocupado ? 'Aguarde…' : 'Salvar'}</button>
      </div>
    </div>
  )
}
