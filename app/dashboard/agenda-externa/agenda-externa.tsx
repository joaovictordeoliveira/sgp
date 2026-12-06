'use client'

import { useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePode } from '@/components/PermissoesProvider'
import Modal from '@/components/Modal'
import { ui } from '@/lib/ui'

const fmt = (s: string) => s.split('-').reverse().join('/')
const waze = (end: string) => `https://waze.com/ul?q=${encodeURIComponent(end)}&navigate=yes`
const vazio = { titulo: '', data: '', hora: '', endereco: '', local: '', rota_id: '' }

export default function AgendaExterna({ iniciais, rotas }: { iniciais: any[]; rotas: { id: string; data: string; status: string }[] }) {
  const supabase = useMemo(() => createClient(), [])
  const pode = usePode()
  const [itens, setItens] = useState(iniciais)
  const [aberto, setAberto] = useState(false)
  const [f, setF] = useState<any>(vazio)
  const [erro, setErro] = useState('')
  const hoje = new Date().toISOString().slice(0, 10)
  const proximos = itens.filter((i) => i.data >= hoje)
  const passados = itens.filter((i) => i.data < hoje).reverse()

  async function salvar() {
    if (!f.titulo.trim() || !f.data) return setErro('Informe título e data.')
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('eventos_agenda').insert({
      titulo: f.titulo.trim(), data: f.data, hora: f.hora || null, local: f.local || null,
      endereco: f.endereco || null, rota_id: f.rota_id || null, tipo: 'externa', criado_por: user?.id,
    }).select().single()
    if (error) return setErro(error.message)
    setItens((p) => [...p, data].sort((a, b) => a.data.localeCompare(b.data)))
    setAberto(false); setF(vazio); setErro('')
  }

  async function excluir(id: string) {
    if (!confirm('Excluir este compromisso?')) return
    const { error } = await supabase.from('eventos_agenda').delete().eq('id', id)
    if (error) return alert(error.message)
    setItens((p) => p.filter((i) => i.id !== id))
  }

  const Linha = ({ i }: { i: any }) => {
    const rota = rotas.find((r) => r.id === i.rota_id)
    return (
      <div className={`${ui.card} p-4 flex flex-wrap items-start justify-between gap-3`}>
        <div>
          <div className="font-semibold">{i.titulo}</div>
          <div className="text-sm text-slate-500">{fmt(i.data)}{i.hora ? ` às ${String(i.hora).slice(0, 5)}` : ''}{i.local ? ` · ${i.local}` : ''}</div>
          {i.endereco && <div className="text-sm text-ink-soft mt-0.5">{i.endereco}</div>}
          {rota && <div className="text-xs text-blue-600 mt-1">Rota vinculada: {fmt(rota.data)} ({rota.status})</div>}
        </div>
        <div className="flex gap-1.5">
          {i.endereco && <a href={waze(i.endereco)} target="_blank" rel="noreferrer" className={ui.btnSmAzul}>Abrir no Waze</a>}
          {pode('agenda', 'excluir') && <button className={ui.btnSmVermelho} onClick={() => excluir(i.id)}>Excluir</button>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {pode('agenda', 'criar') && <div className="flex justify-end"><button className={ui.btn} onClick={() => setAberto(true)}>+ Novo compromisso externo</button></div>}
      <section className="space-y-2.5"><h2 className="font-mono text-[10px] uppercase tracking-wide text-slate-500">Próximos</h2>
        {proximos.map((i) => <Linha key={i.id} i={i} />)}
        {proximos.length === 0 && <p className="text-sm text-slate-500">Nenhum compromisso futuro.</p>}
      </section>
      {passados.length > 0 && <section className="space-y-2.5"><h2 className="font-mono text-[10px] uppercase tracking-wide text-slate-500">Anteriores</h2>{passados.slice(0, 15).map((i) => <Linha key={i.id} i={i} />)}</section>}

      {aberto && (
        <Modal titulo="Novo compromisso externo" onClose={() => setAberto(false)}>
          <div className="space-y-3">
            <input className={ui.input} placeholder="Título *" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <input type="date" className={ui.input} value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} />
              <input type="time" className={ui.input} value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })} />
            </div>
            <input className={ui.input} placeholder="Local (ex.: Câmara Municipal)" value={f.local} onChange={(e) => setF({ ...f, local: e.target.value })} />
            <input className={ui.input} placeholder="Endereço completo (para o Waze)" value={f.endereco} onChange={(e) => setF({ ...f, endereco: e.target.value })} />
            <select className={ui.input} value={f.rota_id} onChange={(e) => setF({ ...f, rota_id: e.target.value })}>
              <option value="">Sem rota vinculada</option>
              {rotas.map((r) => <option key={r.id} value={r.id}>Rota de {fmt(r.data)} — {r.status}</option>)}
            </select>
          </div>
          {erro && <p className="text-sm text-red-700 mt-3">{erro}</p>}
          <div className="flex justify-end gap-2 mt-5"><button className={ui.btnGhost} onClick={() => setAberto(false)}>Cancelar</button><button className={ui.btn} onClick={salvar}>Salvar</button></div>
        </Modal>
      )}
    </div>
  )
}
