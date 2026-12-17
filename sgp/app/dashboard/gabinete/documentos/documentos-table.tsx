'use client'

import { useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePode } from '@/components/PermissoesProvider'
import Modal from '@/components/Modal'
import { ui } from '@/lib/ui'

type D = Record<string, any>
const TIPOS = ['Ofício', 'Requerimento', 'Indicação', 'Moção']
const STATUS = ['Rascunho', 'Protocolado', 'Em análise', 'Respondido', 'Arquivado']
const CLASSES: Record<string, string> = { Rascunho: 'bg-[#EDF1F6] text-[#5B6B82]', Protocolado: 'bg-[#FBEFDD] text-[#8A5D1B]', 'Em análise': 'bg-[#DEEAF6] text-[#1E4E85]', Respondido: 'bg-[#E1EEE4] text-[#2C6B41]', Arquivado: 'bg-[#F4E1DE] text-[#963B2A]' }
const hojeBR = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
const br = (s?: string | null) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '—')
const VAZIO = { tipo: 'Ofício', destinatario: '', assunto: '', responsavel: '', data_protocolo: '', prazo: '', status: 'Rascunho', conteudo: '', modelo_id: '' }

export default function DocumentosTable({ dadosIniciais, equipe, modelos }: { dadosIniciais: D[]; equipe: string[]; modelos: { id: string; titulo: string; categoria: string; conteudo: string }[] }) {
  const supabase = useMemo(() => createClient(), [])
  const pode = usePode()
  const [itens, setItens] = useState<D[]>(dadosIniciais)
  const [busca, setBusca] = useState('')
  const [fTipo, setFTipo] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [fResp, setFResp] = useState('')
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [editando, setEditando] = useState<D | null>(null)
  const [f, setF] = useState<any>(VAZIO)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [pdfId, setPdfId] = useState<string | null>(null)

  const visiveis = itens.filter((d) => {
    if (fTipo && d.tipo !== fTipo) return false
    if (fStatus && d.status !== fStatus) return false
    if (fResp && d.responsavel !== fResp) return false
    const ref = (d.data_protocolo ?? d.data ?? '').slice(0, 10)
    if (de && ref < de) return false
    if (ate && ref > ate) return false
    if (!busca.trim()) return true
    const q = busca.toLowerCase()
    return [d.numero, d.destinatario, d.assunto, d.conteudo].some((v) => String(v ?? '').toLowerCase().includes(q))
  })

  function proximoNumero(tipo: string) {
    const ano = new Date().getFullYear()
    const nums = itens.filter((d) => d.tipo === tipo && String(d.numero).endsWith('/' + ano)).map((d) => parseInt(String(d.numero).split('/')[0], 10)).filter((n) => !isNaN(n))
    return String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4, '0') + '/' + ano
  }

  function abrir(d?: D) {
    setErro('')
    setF(d ? { tipo: d.tipo, destinatario: d.destinatario, assunto: d.assunto, responsavel: d.responsavel ?? '', data_protocolo: d.data_protocolo ?? '', prazo: d.prazo ?? '', status: d.status, conteudo: d.conteudo ?? '', modelo_id: d.modelo_id ?? '' } : VAZIO)
    setEditando(d ?? {})
  }

  function aplicarModelo(id: string) {
    const m = modelos.find((x) => x.id === id)
    if (!m) return setF((x: any) => ({ ...x, modelo_id: '' }))
    if (f.conteudo.trim() && !confirm('Substituir o texto atual pelo do modelo?')) return
    // preenche o que já sabemos; o resto {{campo}} fica para o usuário completar
    const texto = m.conteudo.replace(/\{\{destinatario\}\}/g, f.destinatario || '{{destinatario}}').replace(/\{\{assunto\}\}/g, f.assunto || '{{assunto}}')
    setF((x: any) => ({ ...x, modelo_id: id, conteudo: texto }))
  }

  async function salvar() {
    if (!f.destinatario.trim() || !f.assunto.trim()) return setErro('Informe destinatário e assunto.')
    setOcupado(true)
    const base = {
      tipo: f.tipo, destinatario: f.destinatario.trim(), assunto: f.assunto.trim(), responsavel: f.responsavel || null,
      data_protocolo: f.data_protocolo || null, prazo: f.prazo || null, status: f.status, conteudo: f.conteudo || null, modelo_id: f.modelo_id || null,
    }
    let res
    if (editando?.id) res = await supabase.from('documentos').update(base).eq('id', editando.id).select().single()
    else {
      const uid = (await supabase.auth.getUser()).data.user?.id
      res = await supabase.from('documentos').insert({ ...base, numero: proximoNumero(f.tipo), data: hojeBR(), criado_por: uid }).select().single()
    }
    setOcupado(false)
    if (res.error) return setErro(res.error.message.includes('duplicate') ? 'Esse número já existe; tente salvar de novo.' : res.error.message)
    setItens((p) => (editando?.id ? p.map((x) => (x.id === res.data.id ? res.data : x)) : [res.data, ...p]))
    setEditando(null)
  }

  async function status(id: string, s: string) {
    const { error } = await supabase.from('documentos').update({ status: s }).eq('id', id)
    if (!error) setItens((p) => p.map((i) => (i.id === id ? { ...i, status: s } : i)))
  }

  async function gerarPdf(d: D) {
    if (/\{\{.*?\}\}/.test(d.conteudo ?? '') && !confirm('O texto ainda tem campos {{assim}} sem preencher. Gerar o PDF mesmo assim?')) return
    setPdfId(d.id)
    const r = await fetch('/api/documentos/gerar-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ documentoId: d.id }) })
    const j = await r.json().catch(() => ({}))
    setPdfId(null)
    if (!j.url) return alert(j.error ?? 'Erro ao gerar PDF.')
    setItens((p) => p.map((i) => (i.id === d.id ? { ...i, arquivo_url: j.url } : i)))
    window.open(j.url, '_blank')
  }

  async function excluir(id: string) {
    if (!confirm('Excluir este documento?')) return
    const { error } = await supabase.from('documentos').delete().eq('id', id)
    if (error) return alert(error.message)
    setItens((p) => p.filter((i) => i.id !== id))
  }

  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }))
  const hoje = hojeBR()

  return (
    <div className="space-y-4">
      <div className={`${ui.card} p-4 flex flex-wrap gap-2 items-end`}>
        <input className={`${ui.input} max-w-[230px]`} placeholder="Pesquisar nº, destinatário, texto…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className={`${ui.input} max-w-[140px]`} value={fTipo} onChange={(e) => setFTipo(e.target.value)}><option value="">Todo tipo</option>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select>
        <select className={`${ui.input} max-w-[140px]`} value={fStatus} onChange={(e) => setFStatus(e.target.value)}><option value="">Todo status</option>{STATUS.map((t) => <option key={t}>{t}</option>)}</select>
        <select className={`${ui.input} max-w-[170px]`} value={fResp} onChange={(e) => setFResp(e.target.value)}><option value="">Todo responsável</option>{equipe.map((n) => <option key={n}>{n}</option>)}</select>
        <label className="text-xs text-slate-500">Protocolo de<input type="date" className={`${ui.input} mt-1`} value={de} onChange={(e) => setDe(e.target.value)} /></label>
        <label className="text-xs text-slate-500">até<input type="date" className={`${ui.input} mt-1`} value={ate} onChange={(e) => setAte(e.target.value)} /></label>
        <span className="flex-1" />
        {pode('documentos', 'criar') && <button className={ui.btn} onClick={() => abrir()}>+ Novo documento</button>}
      </div>

      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line"><th className={ui.th}>Documento</th><th className={ui.th}>Destinatário / assunto</th><th className={ui.th}>Responsável</th><th className={ui.th}>Protocolo</th><th className={ui.th}>Prazo</th><th className={ui.th}>Status</th><th className={ui.th}></th></tr></thead>
          <tbody>
            {visiveis.map((d) => {
              const atrasado = d.prazo && d.prazo < hoje && ['Protocolado', 'Em análise'].includes(d.status)
              return (
                <tr key={d.id} className="border-b border-paper-dim align-top">
                  <td className="p-3 font-semibold whitespace-nowrap">{d.tipo} nº {d.numero}</td>
                  <td className="p-3 max-w-sm"><div>{d.destinatario}</div><div className="text-xs text-slate-500">{d.assunto}</div></td>
                  <td className="p-3">{d.responsavel ?? '—'}</td>
                  <td className="p-3">{br(d.data_protocolo)}</td>
                  <td className={`p-3 ${atrasado ? 'text-red-700 font-semibold' : ''}`}>{br(d.prazo)}</td>
                  <td className="p-3"><select disabled={!pode('documentos', 'editar')} value={d.status} onChange={(e) => status(d.id, e.target.value)} className={`text-xs font-semibold border-none px-2.5 py-1 rounded-md ${CLASSES[d.status]}`}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select></td>
                  <td className="p-3 whitespace-nowrap space-x-1.5">
                    {pode('documentos', 'editar') && <button className={ui.btnSmAzul} onClick={() => abrir(d)}>Editar texto</button>}
                    {pode('documentos', 'editar') && <button className={ui.btnSmAzul} disabled={pdfId === d.id} onClick={() => gerarPdf(d)}>{pdfId === d.id ? 'Gerando…' : 'Gerar PDF'}</button>}
                    {d.arquivo_url && <a className={ui.btnSmAzul} href={d.arquivo_url} target="_blank" rel="noreferrer">Ver PDF</a>}
                    {pode('documentos', 'excluir') && <button className={ui.btnSmVermelho} onClick={() => excluir(d.id)}>Excluir</button>}
                  </td>
                </tr>
              )
            })}
            {visiveis.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-500">Nenhum documento encontrado.</td></tr>}
          </tbody>
        </table>
      </div>

      {editando && (
        <Modal titulo={editando.id ? `Editar ${editando.tipo} nº ${editando.numero}` : 'Novo documento'} onClose={() => setEditando(null)} largura="max-w-3xl">
          <div className="grid grid-cols-2 gap-3">
            <label><span className={ui.label}>Tipo</span><select disabled={!!editando.id} className={ui.input} value={f.tipo} onChange={(e) => set('tipo', e.target.value)}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label><span className={ui.label}>Modelo</span><select className={ui.input} value={f.modelo_id} onChange={(e) => aplicarModelo(e.target.value)}><option value="">— sem modelo —</option>{modelos.map((m) => <option key={m.id} value={m.id}>{m.categoria} · {m.titulo}</option>)}</select></label>
            <label className="col-span-2"><span className={ui.label}>Destinatário / órgão *</span><input className={ui.input} value={f.destinatario} onChange={(e) => set('destinatario', e.target.value)} /></label>
            <label className="col-span-2"><span className={ui.label}>Assunto *</span><input className={ui.input} value={f.assunto} onChange={(e) => set('assunto', e.target.value)} /></label>
            <label><span className={ui.label}>Responsável</span><select className={ui.input} value={f.responsavel} onChange={(e) => set('responsavel', e.target.value)}><option value="">—</option>{equipe.map((n) => <option key={n}>{n}</option>)}</select></label>
            <label><span className={ui.label}>Status</span><select className={ui.input} value={f.status} onChange={(e) => set('status', e.target.value)}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label><span className={ui.label}>Data do protocolo</span><input type="date" className={ui.input} value={f.data_protocolo} onChange={(e) => set('data_protocolo', e.target.value)} /></label>
            <label><span className={ui.label}>Prazo de resposta</span><input type="date" className={ui.input} value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></label>
            <label className="col-span-2"><span className={ui.label}>Texto do documento (cada linha vira um parágrafo)</span><textarea rows={12} className={`${ui.input} font-mono text-[13px]`} value={f.conteudo} onChange={(e) => set('conteudo', e.target.value)} placeholder="Vazio = texto padrão. Escolha um modelo para começar." /></label>
          </div>
          {erro && <p className="text-sm text-red-700 mt-3">{erro}</p>}
          <div className="flex justify-end gap-2 mt-5"><button className={ui.btnGhost} onClick={() => setEditando(null)}>Cancelar</button><button className={ui.btn} disabled={ocupado} onClick={salvar}>{ocupado ? 'Salvando…' : 'Salvar'}</button></div>
        </Modal>
      )}
    </div>
  )
}
