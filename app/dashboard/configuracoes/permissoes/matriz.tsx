'use client'

import { Fragment, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ACOES, MODULOS_PERMISSAO, Permissoes } from '@/lib/modulos'
import { ui } from '@/lib/ui'

type Perfil = { id: string; nome: string; descricao: string | null; permissoes: Permissoes }
const ROTULO = { ver: 'Ver', criar: 'Criar', editar: 'Editar', excluir: 'Excluir' } as const

export default function MatrizPermissoes({ perfisIniciais }: { perfisIniciais: Perfil[] }) {
  const supabase = useMemo(() => createClient(), [])
  const [perfis, setPerfis] = useState(perfisIniciais)
  const [selId, setSelId] = useState(perfisIniciais[0]?.id ?? '')
  const sel = perfis.find((p) => p.id === selId)
  const [msg, setMsg] = useState('')

  function marcar(modulo: string, acao: string, valor: boolean) {
    setPerfis((ps) => ps.map((p) => {
      if (p.id !== selId) return p
      const atual = { ...(p.permissoes[modulo] ?? {}) } as any
      atual[acao] = valor
      if (acao === 'ver' && !valor) for (const a of ACOES) atual[a] = false // sem "ver" não há mais nada
      if (acao !== 'ver' && valor) atual.ver = true
      return { ...p, permissoes: { ...p.permissoes, [modulo]: atual } }
    }))
  }

  async function salvar() {
    if (!sel) return
    const { error } = await supabase.from('perfis_acesso').update({ nome: sel.nome, descricao: sel.descricao, permissoes: sel.permissoes }).eq('id', sel.id)
    setMsg(error ? `Erro: ${error.message}` : 'Perfil salvo.')
  }

  async function novo() {
    const nome = prompt('Nome do novo perfil de acesso:')?.trim()
    if (!nome) return
    const { data, error } = await supabase.from('perfis_acesso').insert({ nome, permissoes: {} }).select().single()
    if (error) return alert(error.message)
    setPerfis((p) => [...p, data as Perfil]); setSelId(data.id)
  }

  async function excluir() {
    if (!sel || !confirm(`Excluir o perfil "${sel.nome}"?`)) return
    const { error } = await supabase.from('perfis_acesso').delete().eq('id', sel.id)
    if (error) return alert(error.message.includes('foreign') ? 'Há usuários usando este perfil. Troque o perfil deles antes.' : error.message)
    const resto = perfis.filter((p) => p.id !== sel.id)
    setPerfis(resto); setSelId(resto[0]?.id ?? '')
  }

  const grupos = Array.from(new Set(MODULOS_PERMISSAO.map((m) => m.grupo)))

  return (
    <div className="space-y-4">
      <div className={`${ui.card} p-4 flex flex-wrap gap-3 items-center`}>
        <select className={`${ui.input} max-w-xs`} value={selId} onChange={(e) => { setSelId(e.target.value); setMsg('') }}>
          {perfis.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
        <button className={ui.btnGhost} onClick={novo}>+ Novo perfil</button>
        {sel && <button className={ui.btnSmVermelho} onClick={excluir}>Excluir perfil</button>}
        <span className="flex-1" />
        {msg && <span className="text-sm text-slate-500">{msg}</span>}
        <button className={ui.btn} onClick={salvar} disabled={!sel}>Salvar</button>
      </div>

      {sel && (
        <>
          <div className={`${ui.card} p-4 grid md:grid-cols-2 gap-3`}>
            <label><span className={ui.label}>Nome</span><input className={ui.input} value={sel.nome} onChange={(e) => setPerfis((ps) => ps.map((p) => p.id === selId ? { ...p, nome: e.target.value } : p))} /></label>
            <label><span className={ui.label}>Descrição</span><input className={ui.input} value={sel.descricao ?? ''} onChange={(e) => setPerfis((ps) => ps.map((p) => p.id === selId ? { ...p, descricao: e.target.value } : p))} /></label>
          </div>
          <div className={`${ui.card} overflow-x-auto`}>
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line"><th className={ui.th}>Módulo</th>{ACOES.map((a) => <th key={a} className={`${ui.th} text-center`}>{ROTULO[a]}</th>)}</tr></thead>
              <tbody>
                {grupos.map((g) => (
                  <Fragment key={g}>
                    <tr className="bg-paper-dim"><td colSpan={5} className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-wide text-slate-500">{g}</td></tr>
                    {MODULOS_PERMISSAO.filter((m) => m.grupo === g).map((m) => (
                      <tr key={m.chave} className="border-b border-paper-dim">
                        <td className="p-3">{m.rotulo}</td>
                        {ACOES.map((a) => (
                          <td key={a} className="p-3 text-center">
                            {m.somenteVer && a !== 'ver' ? <span className="text-slate-300">—</span> :
                              <input type="checkbox" checked={!!sel.permissoes[m.chave]?.[a]} onChange={(e) => marcar(m.chave, a, e.target.checked)} />}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
