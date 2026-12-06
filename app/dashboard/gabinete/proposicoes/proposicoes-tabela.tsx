'use client'

import { useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePode } from '@/components/PermissoesProvider'
import Modal from '@/components/Modal'
import { extrairIdAlesp, linkPropositura } from '@/lib/alesp-cliente'
import { TIPOS_MATERIA } from '@/lib/crud-config'
import { ui } from '@/lib/ui'

const STATUS = ['Protocolado', 'Em comissão', 'Em votação', 'Aprovado', 'Arquivado']
const GRAUS = ['Nenhuma', 'Baixa', 'Média', 'Alta']
const TEMAS_SUGERIDOS = ['Igreja', 'LGBTQIA+', 'Transgêneros']
const COR_GRAU: Record<string, string> = { Nenhuma: 'bg-paper-dim text-slate-500', Baixa: 'bg-blue-50 text-blue-700', Média: 'bg-amber-100 text-amber-800', Alta: 'bg-red-100 text-red-800' }
const VAZIO = { tipo: 'PL', origem: 'autoria', numero_protocolo: '', autor: '', titulo: '', resumo: '', prejudicialidade: 'Nenhuma', temas: '', status: 'Protocolado', observacoes: '', alesp: '' }

export default function ProposicoesTabela({ dadosIniciais, isAdmin }: { dadosIniciais: any[]; isAdmin: boolean }) {
  const supabase = useMemo(() => createClient(), [])
  const pode = usePode()
  const [itens, setItens] = useState(dadosIniciais)
  const [busca, setBusca] = useState('')
  const [fOrigem, setFOrigem] = useState('')
  const [fTipo, setFTipo] = useState('')
  const [fGrau, setFGrau] = useState('')
  const [exGrau, setExGrau] = useState('')
  const [exTema, setExTema] = useState('')
  const [editando, setEditando] = useState<any | null>(null)
  const [f, setF] = useState<any>(VAZIO)
  const [erro, setErro] = useState('')
  const [sync, setSync] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const temasConhecidos = useMemo(() => Array.from(new Set([...TEMAS_SUGERIDOS, ...itens.flatMap((i) => i.temas_prejudiciais ?? [])])).sort(), [itens])
  const visiveis = itens.filter((i) => {
    if (fOrigem && i.origem !== fOrigem) return false
    if (fTipo && i.tipo !== fTipo) return false
    if (fGrau && i.prejudicialidade !== fGrau) return false
    if (!busca.trim()) return true
    const q = busca.toLowerCase()
    return [i.titulo, i.numero_protocolo, i.autor, i.resumo, i.observacoes].some((v) => String(v ?? '').toLowerCase().includes(q))
  })

  function abrir(i?: any) {
    setErro('')
    setF(i ? { tipo: i.tipo, origem: i.origem ?? 'autoria', numero_protocolo: i.numero_protocolo ?? '', autor: i.autor ?? '', titulo: i.titulo, resumo: i.resumo ?? '', prejudicialidade: i.prejudicialidade ?? 'Nenhuma', temas: (i.temas_prejudiciais ?? []).join(', '), status: i.status, observacoes: i.observacoes ?? '', alesp: i.alesp_id ?? '' } : VAZIO)
    setEditando(i ?? {})
  }

  async function salvar() {
    if (!f.titulo.trim()) return setErro('Informe a ementa.')
    const alespId = f.alesp ? extrairIdAlesp(f.alesp) : null
    if (f.alesp && !alespId) return setErro('Link/ID da ALESP não reconhecido. Cole o link da propositura ou só o número do IdDocumento.')
    const payload = {
      tipo: f.tipo, origem: f.origem, numero_protocolo: f.numero_protocolo || null, autor: f.autor || null, titulo: f.titulo.trim(),
      resumo: f.resumo || null, prejudicialidade: f.prejudicialidade, status: f.status, observacoes: f.observacoes || null, alesp_id: alespId,
      temas_prejudiciais: f.temas.split(',').map((t: string) => t.trim()).filter(Boolean),
    }
    const q = editando?.id
      ? supabase.from('proposicoes').update(payload).eq('id', editando.id).select().single()
      : supabase.from('proposicoes').insert({ ...payload, criado_por: (await supabase.auth.getUser()).data.user?.id }).select().single()
    const { data, error } = await q
    if (error) return setErro(error.message)
    setItens((p) => (editando?.id ? p.map((x) => (x.id === data.id ? data : x)) : [data, ...p]))
    setEditando(null)
  }

  async function excluir(id: string) {
    if (!confirm('Excluir esta proposição?')) return
    const { error } = await supabase.from('proposicoes').delete().eq('id', id)
    if (error) return alert(error.message)
    setItens((p) => p.filter((i) => i.id !== id))
  }

  async function sincronizar(modo: string) {
    setOcupado(true); setSync('Consultando a ALESP…')
    try {
      const r = await fetch('/api/alesp/sincronizar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modo }) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error)
      if (modo === 'diagnostico') { setSync('Diagnóstico no console do navegador (F12).'); console.log('Diagnóstico ALESP', j); return }
      setSync(`Sincronizado: ${j.proposicoes?.atualizadas ?? 0} proposição(ões) atualizada(s). ${j.proposicoes?.aviso ?? ''}`)
      const { data } = await supabase.from('proposicoes').select('*').order('data', { ascending: false })
      if (data) setItens(data)
    } catch (e: any) { setSync(`Falha: ${e.message}`) } finally { setOcupado(false) }
  }

  const campo = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }))
  const excelHref = `/api/proposicoes/excel?grau=${encodeURIComponent(exGrau)}&tema=${encodeURIComponent(exTema)}`

  return (
    <div className="space-y-4">
      <div className={`${ui.card} p-4 space-y-3`}>
        <div className="flex flex-wrap gap-2 items-center">
          <input className={`${ui.input} max-w-xs`} placeholder="Pesquisar ementa, número, autor…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <select className={`${ui.input} max-w-[160px]`} value={fOrigem} onChange={(e) => setFOrigem(e.target.value)}><option value="">Autoria e acomp.</option><option value="autoria">Autoria</option><option value="acompanhamento">Acompanhamento</option></select>
          <select className={`${ui.input} max-w-[170px]`} value={fTipo} onChange={(e) => setFTipo(e.target.value)}><option value="">Todos os tipos</option>{TIPOS_MATERIA.map((t) => <option key={t}>{t}</option>)}</select>
          <select className={`${ui.input} max-w-[170px]`} value={fGrau} onChange={(e) => setFGrau(e.target.value)}><option value="">Toda prejudicialidade</option>{GRAUS.map((g) => <option key={g}>{g}</option>)}</select>
          <span className="flex-1" />
          {pode('proposicoes', 'editar') && <button className={ui.btnGhost} disabled={ocupado} onClick={() => sincronizar('proposicoes')}>Atualizar da ALESP</button>}
          {isAdmin && <button className={ui.btnSmAzul} disabled={ocupado} onClick={() => sincronizar('diagnostico')}>Diagnóstico</button>}
          {pode('proposicoes', 'criar') && <button className={ui.btn} onClick={() => abrir()}>+ Nova proposição</button>}
        </div>
        <div className="flex flex-wrap gap-2 items-center border-t border-line pt-3">
          <span className="font-mono text-[10px] uppercase tracking-wide text-slate-500">Baixar Excel (Prejudiciais)</span>
          <select className={`${ui.input} max-w-[150px] py-1.5`} value={exGrau} onChange={(e) => setExGrau(e.target.value)}><option value="">Qualquer grau</option>{GRAUS.slice(1).map((g) => <option key={g}>{g}</option>)}</select>
          <select className={`${ui.input} max-w-[170px] py-1.5`} value={exTema} onChange={(e) => setExTema(e.target.value)}><option value="">Qualquer tema</option>{temasConhecidos.map((t) => <option key={t}>{t}</option>)}</select>
          <a href={excelHref} className={ui.btnSmAzul}>Baixar .xlsx</a>
          {sync && <span className="text-xs text-slate-500 ml-2">{sync}</span>}
        </div>
      </div>

      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line"><th className={ui.th}>Tipo</th><th className={ui.th}>Número</th><th className={ui.th}>Autor</th><th className={ui.th}>Ementa</th><th className={ui.th}>Prejudicialidade</th><th className={ui.th}>Tramitação</th><th className={ui.th}></th></tr></thead>
          <tbody>
            {visiveis.map((i) => (
              <tr key={i.id} className="border-b border-paper-dim align-top">
                <td className="p-3 whitespace-nowrap">{i.tipo}<div className="text-[10px] text-slate-500">{i.origem === 'acompanhamento' ? 'acompanhamento' : 'autoria'}</div></td>
                <td className="p-3 whitespace-nowrap">{i.numero_protocolo ?? '—'}</td>
                <td className="p-3">{i.autor ?? '—'}</td>
                <td className="p-3 max-w-md"><div className="font-medium">{i.titulo}</div>{i.resumo && <div className="text-xs text-slate-500 mt-1 line-clamp-2">{i.resumo}</div>}{i.observacoes && <div className="text-xs text-ink-soft mt-1 italic line-clamp-2">Obs.: {i.observacoes}</div>}</td>
                <td className="p-3"><span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${COR_GRAU[i.prejudicialidade] ?? ''}`}>{i.prejudicialidade}</span>{(i.temas_prejudiciais ?? []).length > 0 && <div className="text-[10px] text-slate-500 mt-1">{i.temas_prejudiciais.join(', ')}</div>}</td>
                <td className="p-3 text-xs"><div className="font-semibold">{i.etapa_atual ?? i.status}</div>{i.ultimo_andamento && <div className="text-slate-500 line-clamp-2">{i.ultimo_andamento}</div>}{i.ultimo_andamento_data && <div className="text-slate-300">{i.ultimo_andamento_data.split('-').reverse().join('/')}</div>}</td>
                <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                  {i.alesp_id && <a href={linkPropositura(i.alesp_id)} target="_blank" rel="noreferrer" className={ui.btnSmAzul}>ALESP</a>}
                  {pode('proposicoes', 'editar') && <button className={ui.btnSmAzul} onClick={() => abrir(i)}>Editar</button>}
                  {pode('proposicoes', 'excluir') && <button className={ui.btnSmVermelho} onClick={() => excluir(i.id)}>Excluir</button>}
                </td>
              </tr>
            ))}
            {visiveis.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-500">Nenhuma proposição encontrada.</td></tr>}
          </tbody>
        </table>
      </div>

      {editando && (
        <Modal titulo={editando.id ? 'Editar proposição' : 'Nova proposição'} onClose={() => setEditando(null)} largura="max-w-2xl">
          <div className="grid grid-cols-2 gap-3">
            <label><span className={ui.label}>Tipo</span><select className={ui.input} value={f.tipo} onChange={(e) => campo('tipo', e.target.value)}>{TIPOS_MATERIA.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label><span className={ui.label}>Origem</span><select className={ui.input} value={f.origem} onChange={(e) => campo('origem', e.target.value)}><option value="autoria">Autoria do mandato</option><option value="acompanhamento">Acompanhamento (terceiros)</option></select></label>
            <label><span className={ui.label}>Número</span><input className={ui.input} value={f.numero_protocolo} onChange={(e) => campo('numero_protocolo', e.target.value)} placeholder="ex.: 123/2026" /></label>
            <label><span className={ui.label}>Autor</span><input className={ui.input} value={f.autor} onChange={(e) => campo('autor', e.target.value)} /></label>
            <label className="col-span-2"><span className={ui.label}>Ementa *</span><textarea rows={3} className={ui.input} value={f.titulo} onChange={(e) => campo('titulo', e.target.value)} /></label>
            <label className="col-span-2"><span className={ui.label}>Resumo</span><textarea rows={3} className={ui.input} value={f.resumo} onChange={(e) => campo('resumo', e.target.value)} /></label>
            <label><span className={ui.label}>Prejudicialidade</span><select className={ui.input} value={f.prejudicialidade} onChange={(e) => campo('prejudicialidade', e.target.value)}>{GRAUS.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label><span className={ui.label}>Temas (separados por vírgula)</span><input className={ui.input} list="temas" value={f.temas} onChange={(e) => campo('temas', e.target.value)} placeholder="Igreja, LGBTQIA+" /><datalist id="temas">{temasConhecidos.map((t) => <option key={t} value={t} />)}</datalist></label>
            <label><span className={ui.label}>Situação interna</span><select className={ui.input} value={f.status} onChange={(e) => campo('status', e.target.value)}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label><span className={ui.label}>Link ou ID da ALESP</span><input className={ui.input} value={f.alesp} onChange={(e) => campo('alesp', e.target.value)} placeholder="al.sp.gov.br/propositura/…" /></label>
            <label className="col-span-2"><span className={ui.label}>Observações</span><textarea rows={2} className={ui.input} value={f.observacoes} onChange={(e) => campo('observacoes', e.target.value)} /></label>
          </div>
          {erro && <p className="text-sm text-red-700 mt-3">{erro}</p>}
          <div className="flex justify-end gap-2 mt-5"><button className={ui.btnGhost} onClick={() => setEditando(null)}>Cancelar</button><button className={ui.btn} onClick={salvar}>Salvar</button></div>
        </Modal>
      )}
    </div>
  )
}
