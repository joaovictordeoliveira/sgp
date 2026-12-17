'use client'

import { useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePode } from '@/components/PermissoesProvider'
import Modal from '@/components/Modal'
import { ui } from '@/lib/ui'
import ImportarPlanilha from '@/components/ImportarPlanilha'
import { CONFIGS, Campo } from '@/lib/crud-config'

const fmtData = (s?: string | null) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '—')
const hojeISO = () => new Date().toISOString().slice(0, 10)

function celula(c: Campo, v: any) {
  if (v === null || v === undefined || v === '') return <span className="text-slate-300">—</span>
  if (c.formato === 'sim-nao') return v ? 'Sim' : 'Não'
  if (c.formato === 'data') return fmtData(v)
  if (c.formato === 'moeda') return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  if (c.formato === 'cor') return <span className="inline-flex items-center gap-2"><span className="w-4 h-4 rounded-full border border-line" style={{ background: v }} />{v}</span>
  const t = String(v)
  return t.length > 80 ? t.slice(0, 80) + '…' : t
}

export default function Crud({ config, dadosIniciais }: { config: string; dadosIniciais: any[] }) {
  const cfg = CONFIGS[config]
  const pode = usePode()
  const supabase = useMemo(() => createClient(), [])
  const [itens, setItens] = useState<any[]>(dadosIniciais)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('')
  const [editando, setEditando] = useState<any | null>(null) // {} = novo
  const [form, setForm] = useState<any>({})
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const podeCriar = pode(cfg.modulo, 'criar')
  const podeEditar = pode(cfg.modulo, 'editar')
  const podeExcluir = pode(cfg.modulo, 'excluir')

  const opcoesFiltro = useMemo(() => {
    if (!cfg.filtro) return []
    return Array.from(new Set(itens.map((i) => i[cfg.filtro!.campo]).filter(Boolean))).sort() as string[]
  }, [itens, cfg])

  const visiveis = itens.filter((i) => {
    if (filtro && i[cfg.filtro!.campo] !== filtro) return false
    if (!busca.trim()) return true
    const q = busca.toLowerCase()
    return cfg.busca.some((k) => String(i[k] ?? '').toLowerCase().includes(q))
  })

  function abrir(item?: any) {
    setErro('')
    if (item) setForm({ ...item })
    else setForm(Object.fromEntries(cfg.campos.map((c) => [c.nome, c.padrao ?? (c.tipo === 'checkbox' ? false : '')])))
    setEditando(item ?? {})
  }

  async function salvar() {
    setErro('')
    const payload: any = {}
    for (const c of cfg.campos) {
      let v = form[c.nome]
      if (c.tipo === 'checkbox') { payload[c.nome] = !!v; continue }
      v = typeof v === 'string' ? v.trim() : v
      if (c.obrigatorio && (v === '' || v == null)) return setErro(`Preencha: ${c.rotulo}.`)
      const msg = c.validar?.(String(v ?? ''))
      if (msg) return setErro(msg)
      if (c.tipo === 'number') payload[c.nome] = v === '' || v == null ? null : Number(String(v).replace(',', '.'))
      else payload[c.nome] = v === '' ? null : v
    }
    setSalvando(true)
    try {
      if (editando?.id) {
        const { data, error } = await supabase.from(cfg.tabela).update(payload).eq('id', editando.id).select().single()
        if (error) throw error
        setItens((p) => p.map((i) => (i.id === editando.id ? data : i)))
      } else {
        const { data: { user } } = await supabase.auth.getUser()
        const { data, error } = await supabase.from(cfg.tabela).insert({ ...payload, criado_por: user?.id }).select().single()
        if (error) throw error
        setItens((p) => [data, ...p])
      }
      setEditando(null)
    } catch (e: any) {
      setErro(e.message?.includes('duplicate') ? 'Já existe um registro com este valor único (nome ou CNPJ).' : e.message ?? 'Erro ao salvar.')
    } finally { setSalvando(false) }
  }

  async function excluir(id: string) {
    if (!confirm(`Excluir este ${cfg.singular}?`)) return
    const { error } = await supabase.from(cfg.tabela).delete().eq('id', id)
    if (error) return alert(error.message)
    setItens((p) => p.filter((i) => i.id !== id))
  }

  async function mover(item: any, status: string) {
    const { data, error } = await supabase.from(cfg.tabela).update({ [cfg.kanban!.campo]: status }).eq('id', item.id).select().single()
    if (error) return alert(error.message)
    setItens((p) => p.map((i) => (i.id === item.id ? data : i)))
  }

  const colunas = cfg.campos.filter((c) => c.coluna)

  return (
    <div className="space-y-4">
      <div className={`${ui.card} p-4 flex flex-wrap gap-3 items-center justify-between`}>
        <div className="flex gap-2 flex-wrap flex-1">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar…" className={`${ui.input} max-w-xs`} />
          {cfg.filtro && (
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)} className={`${ui.input} max-w-[220px]`}>
              <option value="">{cfg.filtro.rotulo}</option>
              {opcoesFiltro.map((o) => <option key={o}>{o}</option>)}
            </select>
          )}
        </div>
        {podeCriar && <button onClick={() => abrir()} className={ui.btn}>+ Novo {cfg.singular}</button>}
        {podeCriar && config !== 'emendas' && <ImportarPlanilha tabela={cfg.tabela} campos={cfg.campos} />}
      </div>

      {cfg.kanban ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cfg.kanban.colunas.map((col, idx) => {
            const cards = visiveis.filter((i) => i[cfg.kanban!.campo] === col)
            return (
              <div key={col} className="bg-paper-dim rounded-xl p-3 min-h-[200px]">
                <div className="flex justify-between mb-3 px-1"><span className="font-mono text-[10px] uppercase tracking-wide text-slate-500">{col}</span><span className="text-xs text-slate-500">{cards.length}</span></div>
                <div className="space-y-2.5">
                  {cards.map((i) => {
                    const lk = cfg.link?.(i)
                    return (
                      <div key={i.id} className={`${ui.card} p-3`}>
                        <div className="font-semibold text-sm">{cfg.kanban!.titulo(i)}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{cfg.kanban!.sub(i)}</div>
                        {i.objeto && <div className="text-xs text-ink-soft mt-1.5 line-clamp-2">{i.objeto}</div>}
                        <div className="flex flex-wrap gap-1.5 mt-2.5">
                          {podeEditar && idx > 0 && <button className={ui.btnSm} onClick={() => mover(i, cfg.kanban!.colunas[idx - 1])}>◀</button>}
                          {podeEditar && idx < cfg.kanban!.colunas.length - 1 && <button className={ui.btnSm} onClick={() => mover(i, cfg.kanban!.colunas[idx + 1])}>▶</button>}
                          {lk && <a href={lk.href} target="_blank" rel="noreferrer" className={ui.btnSmAzul}>{lk.rotulo}</a>}
                          {podeEditar && <button className={ui.btnSmAzul} onClick={() => abrir(i)}>Editar</button>}
                          {podeExcluir && <button className={ui.btnSmVermelho} onClick={() => excluir(i.id)}>Excluir</button>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className={`${ui.card} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line">{colunas.map((c) => <th key={c.nome} className={ui.th}>{c.rotulo.split(' (')[0]}</th>)}<th className={ui.th}></th></tr></thead>
            <tbody>
              {visiveis.map((i) => {
                const atrasado = cfg.alertaData && i[cfg.alertaData.campo] && i[cfg.alertaData.campo] < hojeISO() && !cfg.alertaData.ignorarSe(i)
                return (
                  <tr key={i.id} className={`border-b border-paper-dim ${atrasado ? 'bg-red-50' : ''}`}>
                    {colunas.map((c) => <td key={c.nome} className="p-3 align-top">{celula(c, i[c.nome])}</td>)}
                    <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                      {podeEditar && <button className={ui.btnSmAzul} onClick={() => abrir(i)}>Editar</button>}
                      {podeExcluir && <button className={ui.btnSmVermelho} onClick={() => excluir(i.id)}>Excluir</button>}
                    </td>
                  </tr>
                )
              })}
              {visiveis.length === 0 && <tr><td colSpan={colunas.length + 1} className="p-8 text-center text-slate-500">Nenhum registro encontrado.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {editando && (
        <Modal titulo={editando.id ? `Editar ${cfg.singular}` : `Novo ${cfg.singular}`} onClose={() => setEditando(null)} largura="max-w-2xl">
          <div className="grid grid-cols-2 gap-3">
            {cfg.campos.map((c) => (
              <label key={c.nome} className={c.largo || c.tipo === 'textarea' ? 'col-span-2' : ''}>
                {c.tipo === 'checkbox' ? (
                  <span className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form[c.nome]} onChange={(e) => setForm({ ...form, [c.nome]: e.target.checked })} />{c.rotulo}</span>
                ) : (
                  <>
                    <span className={ui.label}>{c.rotulo}{c.obrigatorio && ' *'}</span>
                    {c.tipo === 'textarea' ? (
                      <textarea rows={c.nome === 'conteudo' || c.nome === 'parecer' ? 10 : 3} value={form[c.nome] ?? ''} onChange={(e) => setForm({ ...form, [c.nome]: e.target.value })} className={ui.input} />
                    ) : c.tipo === 'select' ? (
                      <select value={form[c.nome] ?? ''} onChange={(e) => setForm({ ...form, [c.nome]: e.target.value })} className={ui.input}>
                        <option value="">—</option>{c.opcoes!.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input type={c.tipo === 'color' ? 'color' : c.tipo === 'number' ? 'number' : c.tipo ?? 'text'} step={c.tipo === 'number' ? 'any' : undefined}
                        value={form[c.nome] ?? ''} onChange={(e) => setForm({ ...form, [c.nome]: c.mascara ? c.mascara(e.target.value) : e.target.value })}
                        className={`${ui.input} ${c.tipo === 'color' ? 'h-10 p-1' : ''}`} />
                    )}
                  </>
                )}
              </label>
            ))}
          </div>
          {erro && <p className="text-sm text-red-700 mt-3">{erro}</p>}
          <div className="flex justify-end gap-2 mt-5">
            <button onClick={() => setEditando(null)} className={ui.btnGhost}>Cancelar</button>
            <button onClick={salvar} disabled={salvando} className={ui.btn}>{salvando ? 'Salvando…' : 'Salvar'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
