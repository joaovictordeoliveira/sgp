'use client'

import { useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePode } from '@/components/PermissoesProvider'
import Modal from '@/components/Modal'
import { ui } from '@/lib/ui'

type A = Record<string, any>
const CLASSIFICACOES = ['Saúde', 'Educação', 'Segurança', 'Transporte', 'Infraestrutura', 'Assistência social', 'Emprego e renda', 'Moradia', 'Meio ambiente', 'Solicitação de reunião', 'Outros']
const STATUS_CLASSES: Record<string, string> = { 'Aberto': 'bg-[#FBEFDD] text-[#8A5D1B]', 'Em andamento': 'bg-[#DEEAF6] text-[#1E4E85]', 'Concluído': 'bg-[#E1EEE4] text-[#2C6B41]' }
const VAZIO = { cidadao: '', telefone: '', email: '', bairro: '', municipio: '', endereco: '', data_nascimento: '', cpf: '', assunto: '', descricao: '', observacao: '', canal: 'WhatsApp', status: 'Aberto', responsavel_id: '', alerta: false, alerta_data: '', alerta_texto: '' }

const so = (v: string) => v.replace(/\D/g, '')
const mascaraCPF = (v: string) => so(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
function cpfValido(v: string) {
  const c = so(v)
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false
  const dig = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r }
  return dig(9) === Number(c[9]) && dig(10) === Number(c[10])
}
function idade(d: string | null) {
  if (!d) return null
  const [a, m, di] = d.split('-').map(Number); const h = new Date()
  let i = h.getFullYear() - a
  if (h.getMonth() + 1 < m || (h.getMonth() + 1 === m && h.getDate() < di)) i--
  return i
}
const br = (s?: string | null) => (s ? s.split('-').reverse().join('/') : '—')

export default function AtendimentosTable({ dadosIniciais, equipe }: { dadosIniciais: A[]; equipe: { id: string; nome: string }[] }) {
  const supabase = useMemo(() => createClient(), [])
  const pode = usePode()
  const [itens, setItens] = useState<A[]>(dadosIniciais)
  const [busca, setBusca] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [fAssunto, setFAssunto] = useState('')
  const [fResp, setFResp] = useState('')
  const [soAlerta, setSoAlerta] = useState(false)
  const [editando, setEditando] = useState<A | null>(null)
  const [f, setF] = useState<any>(VAZIO)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [historicoDe, setHistoricoDe] = useState<A | null>(null)
  const nomeResp = (id: string | null) => equipe.find((e) => e.id === id)?.nome ?? '—'

  const visiveis = itens.filter((i) => {
    if (fStatus && i.status !== fStatus) return false
    if (fAssunto && i.assunto !== fAssunto) return false
    if (fResp && i.responsavel_id !== fResp) return false
    if (soAlerta && !i.alerta) return false
    if (!busca.trim()) return true
    const q = busca.toLowerCase()
    return [i.cidadao, i.assunto, i.descricao, i.observacao, i.bairro, i.municipio, i.telefone].some((v) => String(v ?? '').toLowerCase().includes(q))
  })

  // histórico do cidadão: mesmo CPF, ou mesmo telefone, ou mesmo nome
  const historico = (a: A) => itens.filter((i) => {
    if (a.cpf && i.cpf && so(a.cpf) === so(i.cpf)) return true
    if (a.telefone && i.telefone && so(a.telefone) === so(i.telefone)) return true
    return i.cidadao.trim().toLowerCase() === a.cidadao.trim().toLowerCase()
  }).sort((x, y) => String(y.data).localeCompare(String(x.data)))

  function abrir(a?: A) {
    setErro('')
    setF(a ? Object.fromEntries(Object.keys(VAZIO).map((k) => [k, a[k] ?? (k === 'alerta' ? false : '')])) : VAZIO)
    setEditando(a ?? {})
  }

  async function salvar() {
    if (!f.cidadao.trim() || !f.assunto.trim()) return setErro('Informe o nome do cidadão e o assunto.')
    if (f.cpf && !cpfValido(f.cpf)) return setErro('CPF inválido.')
    if (f.alerta && !f.alerta_data && !f.alerta_texto.trim()) return setErro('Para o alerta, informe a data ou o texto do que precisa ser lembrado.')
    const nn = (v: string) => (v?.trim ? v.trim() || null : v || null)
    const payload = {
      cidadao: f.cidadao.trim(), assunto: f.assunto.trim(), bairro: f.bairro.trim() || '—', municipio: nn(f.municipio), endereco: nn(f.endereco),
      telefone: nn(f.telefone), email: nn(f.email), canal: f.canal, status: f.status, data_nascimento: f.data_nascimento || null, cpf: f.cpf || null,
      descricao: nn(f.descricao), observacao: nn(f.observacao), responsavel_id: f.responsavel_id || null,
      alerta: !!f.alerta, alerta_data: f.alerta ? f.alerta_data || null : null, alerta_texto: f.alerta ? nn(f.alerta_texto) : null,
    }
    setSalvando(true)
    const q = editando?.id
      ? supabase.from('atendimentos').update(payload).eq('id', editando.id).select().single()
      : supabase.from('atendimentos').insert({ ...payload, criado_por: (await supabase.auth.getUser()).data.user?.id }).select().single()
    const { data, error } = await q
    setSalvando(false)
    if (error) return setErro(error.message)
    setItens((p) => (editando?.id ? p.map((x) => (x.id === data.id ? data : x)) : [data, ...p]))
    setEditando(null)
  }

  async function atualizarStatus(id: string, status: string) {
    const { error } = await supabase.from('atendimentos').update({ status }).eq('id', id)
    if (!error) setItens((p) => p.map((i) => (i.id === id ? { ...i, status } : i)))
  }
  async function excluir(id: string) {
    if (!confirm('Excluir este atendimento?')) return
    const { error } = await supabase.from('atendimentos').delete().eq('id', id)
    if (error) return alert(error.message)
    setItens((p) => p.filter((i) => i.id !== id))
  }

  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }))
  const L = ({ r, children, cls = '' }: { r: string; children: React.ReactNode; cls?: string }) => <label className={cls}><span className={ui.label}>{r}</span>{children}</label>

  return (
    <div className="space-y-4">
      <div className={`${ui.card} p-4 flex flex-wrap gap-2 items-center`}>
        <input className={`${ui.input} max-w-xs`} placeholder="Pesquisar nome, assunto, observação…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className={`${ui.input} max-w-[150px]`} value={fStatus} onChange={(e) => setFStatus(e.target.value)}><option value="">Todo status</option><option>Aberto</option><option>Em andamento</option><option>Concluído</option></select>
        <select className={`${ui.input} max-w-[180px]`} value={fAssunto} onChange={(e) => setFAssunto(e.target.value)}><option value="">Toda classificação</option>{Array.from(new Set([...CLASSIFICACOES, ...itens.map((i) => i.assunto)])).sort().map((c) => <option key={c}>{c}</option>)}</select>
        <select className={`${ui.input} max-w-[170px]`} value={fResp} onChange={(e) => setFResp(e.target.value)}><option value="">Todo responsável</option>{equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={soAlerta} onChange={(e) => setSoAlerta(e.target.checked)} />Só com alerta</label>
        <span className="flex-1" />
        {pode('atendimentos', 'criar') && <button className={ui.btn} onClick={() => abrir()}>+ Novo atendimento</button>}
      </div>

      <div className={`${ui.card} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line"><th className={ui.th}>Cidadão</th><th className={ui.th}>Assunto</th><th className={ui.th}>Responsável</th><th className={ui.th}>Local</th><th className={ui.th}>Idade</th><th className={ui.th}>Status</th><th className={ui.th}></th></tr></thead>
          <tbody>
            {visiveis.map((i) => (
              <tr key={i.id} className="border-b border-paper-dim align-top">
                <td className="p-3 whitespace-nowrap"><div className="font-semibold">{i.cidadao}{i.alerta && <span title={i.alerta_texto ?? 'Alerta'} className="ml-1.5 text-red-600">⚑</span>}</div><div className="text-xs text-slate-500">{i.telefone ?? ''}</div></td>
                <td className="p-3 max-w-xs"><div>{i.assunto}</div>{i.observacao && <div className="text-xs text-slate-500 line-clamp-2 mt-0.5">Obs.: {i.observacao}</div>}</td>
                <td className="p-3">{nomeResp(i.responsavel_id)}</td>
                <td className="p-3">{[i.bairro, i.municipio].filter((v) => v && v !== '—').join(' / ') || '—'}</td>
                <td className="p-3">{idade(i.data_nascimento) ?? '—'}</td>
                <td className="p-3">
                  <select disabled={!pode('atendimentos', 'editar')} value={i.status} onChange={(e) => atualizarStatus(i.id, e.target.value)} className={`text-xs font-semibold border-none px-2.5 py-1 rounded-md ${STATUS_CLASSES[i.status]}`}><option>Aberto</option><option>Em andamento</option><option>Concluído</option></select>
                  <div className="text-[10px] text-slate-300 mt-1">{br(i.data)}</div>
                </td>
                <td className="p-3 whitespace-nowrap space-x-1.5">
                  <button className={ui.btnSmAzul} onClick={() => setHistoricoDe(i)}>Histórico</button>
                  {pode('atendimentos', 'editar') && <button className={ui.btnSmAzul} onClick={() => abrir(i)}>Editar</button>}
                  {pode('atendimentos', 'excluir') && <button className={ui.btnSmVermelho} onClick={() => excluir(i.id)}>Excluir</button>}
                </td>
              </tr>
            ))}
            {visiveis.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-500">Nenhum atendimento encontrado.</td></tr>}
          </tbody>
        </table>
      </div>

      {editando && (
        <Modal titulo={editando.id ? 'Editar atendimento' : 'Novo atendimento'} onClose={() => setEditando(null)} largura="max-w-3xl">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <L r="Nome completo *" cls="md:col-span-2 col-span-2"><input className={ui.input} value={f.cidadao} onChange={(e) => set('cidadao', e.target.value)} /></L>
            <L r="CPF"><input className={ui.input} value={f.cpf} placeholder="000.000.000-00" onChange={(e) => set('cpf', mascaraCPF(e.target.value))} /></L>
            <L r="Telefone"><input className={ui.input} value={f.telefone} onChange={(e) => set('telefone', e.target.value)} /></L>
            <L r="E-mail"><input type="email" className={ui.input} value={f.email} onChange={(e) => set('email', e.target.value)} /></L>
            <L r="Nascimento"><input type="date" className={ui.input} value={f.data_nascimento} onChange={(e) => set('data_nascimento', e.target.value)} /></L>
            <L r="Endereço" cls="col-span-2"><input className={ui.input} value={f.endereco} onChange={(e) => set('endereco', e.target.value)} /></L>
            <L r="Bairro"><input className={ui.input} value={f.bairro} onChange={(e) => set('bairro', e.target.value)} /></L>
            <L r="Município"><input className={ui.input} value={f.municipio} onChange={(e) => set('municipio', e.target.value)} /></L>
            <L r="Assunto (classificação) *"><input className={ui.input} list="classif" value={f.assunto} onChange={(e) => set('assunto', e.target.value)} /><datalist id="classif">{CLASSIFICACOES.map((c) => <option key={c} value={c} />)}</datalist></L>
            <L r="Responsável"><select className={ui.input} value={f.responsavel_id} onChange={(e) => set('responsavel_id', e.target.value)}><option value="">—</option>{equipe.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></L>
            <L r="Canal"><select className={ui.input} value={f.canal} onChange={(e) => set('canal', e.target.value)}><option>WhatsApp</option><option>Telefone</option><option>E-mail</option><option>Presencial</option></select></L>
            <L r="Status"><select className={ui.input} value={f.status} onChange={(e) => set('status', e.target.value)}><option>Aberto</option><option>Em andamento</option><option>Concluído</option></select></L>
            <L r="Descrição" cls="col-span-2 md:col-span-3"><textarea rows={3} className={ui.input} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} /></L>
            <L r="Observação" cls="col-span-2 md:col-span-3"><textarea rows={2} className={ui.input} value={f.observacao} onChange={(e) => set('observacao', e.target.value)} /></L>
            <div className="col-span-2 md:col-span-3 border border-line rounded-lg p-3 space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.alerta} onChange={(e) => set('alerta', e.target.checked)} />Criar alerta (aparece na Visão geral)</label>
              {f.alerta && <div className="grid grid-cols-3 gap-3"><input type="date" className={ui.input} value={f.alerta_data} onChange={(e) => set('alerta_data', e.target.value)} /><input className={`${ui.input} col-span-2`} placeholder="O que precisa ser lembrado?" value={f.alerta_texto} onChange={(e) => set('alerta_texto', e.target.value)} /></div>}
            </div>
          </div>
          {erro && <p className="text-sm text-red-700 mt-3">{erro}</p>}
          <div className="flex justify-end gap-2 mt-5"><button className={ui.btnGhost} onClick={() => setEditando(null)}>Cancelar</button><button className={ui.btn} disabled={salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar'}</button></div>
        </Modal>
      )}

      {historicoDe && (
        <Modal titulo={`Histórico — ${historicoDe.cidadao}`} onClose={() => setHistoricoDe(null)} largura="max-w-xl">
          <div className="space-y-2.5">
            {historico(historicoDe).map((h) => (
              <div key={h.id} className="border border-line rounded-lg p-3">
                <div className="flex justify-between text-xs text-slate-500"><span>{br(h.data)} · {h.canal}</span><span>{h.status}</span></div>
                <div className="font-semibold text-sm mt-0.5">{h.assunto}</div>
                {h.descricao && <p className="text-sm text-ink-soft mt-1">{h.descricao}</p>}
                {h.observacao && <p className="text-xs text-slate-500 mt-1">Obs.: {h.observacao}</p>}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
