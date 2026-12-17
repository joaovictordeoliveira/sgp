'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { usePode } from '@/components/PermissoesProvider'
import { ui } from '@/lib/ui'

type Filtros = { bairro: string; municipio: string; tag: string }
type Segmento = { id: string; nome: string; filtros: Partial<Filtros> | null; criado_em: string }
const CANAIS: [string, string][] = [['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['email', 'E-mail']]
const VAZIO: Filtros = { bairro: '', municipio: '', tag: '' }
const descrever = (f?: Partial<Filtros> | null) => [f?.bairro && `Bairro: ${f.bairro}`, f?.municipio && `Município: ${f.municipio}`, f?.tag && `Etiqueta: ${f.tag}`].filter(Boolean).join(' · ') || 'Todos os eleitores'

export default function SegmentacaoTool(p: { bairros: string[]; municipios: string[]; tags: string[]; totalEleitores: number; segmentosIniciais: Segmento[]; pretextos: { id: string; titulo: string; texto: string }[]; wppGabinete: string | null }) {
  const supabase = useMemo(() => createClient(), [])
  const pode = usePode()
  const [filtros, setFiltros] = useState<Filtros>(VAZIO)
  const [contagem, setContagem] = useState<number | null>(null)
  const [nomeLista, setNomeLista] = useState('')
  const [segmentos, setSegmentos] = useState(p.segmentosIniciais)
  const [canais, setCanais] = useState<string[]>(['whatsapp'])
  const [mensagem, setMensagem] = useState('')
  const [campanha, setCampanha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [res, setRes] = useState<any>(null)
  const [ind, setInd] = useState({ nome: '', telefone: '', email: '' })

  const ativos = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v)) as Partial<Filtros>
  const toggle = (c: string) => setCanais((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))
  const setF = (k: keyof Filtros, v: string) => { setFiltros({ ...filtros, [k]: v }); setContagem(null) }

  async function enviar(modo: 'campanha' | 'individual') {
    if (!mensagem.trim() || !canais.length) return setRes({ error: 'Escreva a mensagem e escolha ao menos um canal.' })
    if (modo === 'campanha') {
      if (!campanha.trim()) return setRes({ error: 'Dê um nome à campanha.' })
      if (!confirm(`Disparar para ${contagem ?? 'todos os'} contatos (${descrever(ativos)})? Máximo de 300 por clique.`)) return
    }
    setEnviando(true); setRes(null)
    const r = await fetch('/api/comunicacao/enviar', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modo, canais, filtros: ativos, mensagem, assunto: campanha, campanhaNome: campanha, destino: modo === 'individual' ? ind : undefined }),
    })
    setRes(await r.json().catch(() => ({ error: 'Resposta inválida do servidor.' })))
    setEnviando(false)
  }

  async function contar() {
    let q = supabase.from('eleitores').select('id', { count: 'exact', head: true })
    if (filtros.bairro) q = q.eq('bairro', filtros.bairro)
    if (filtros.municipio) q = q.eq('municipio', filtros.municipio)
    if (filtros.tag) q = q.contains('tags', [filtros.tag])
    const { count } = await q
    setContagem(count ?? 0)
  }

  async function salvarLista() {
    if (!nomeLista.trim()) return
    const { data, error } = await supabase.from('segmentos').insert({ nome: nomeLista.trim(), filtros: ativos }).select().single()
    if (error) return alert(error.message)
    setSegmentos((s) => [data as Segmento, ...s]); setNomeLista('')
  }
  async function excluirLista(id: string) {
    const { error } = await supabase.from('segmentos').delete().eq('id', id)
    if (!error) setSegmentos((s) => s.filter((x) => x.id !== id))
  }

  const digitos = ind.telefone.replace(/\D/g, '')
  const linkWa = digitos.length >= 10 ? `https://wa.me/${digitos.startsWith('55') ? digitos : '55' + digitos}?text=${encodeURIComponent(mensagem.replace(/\{\{\s*nome\s*\}\}/gi, ind.nome.split(' ')[0] || ''))}` : null
  const podeEnviar = pode('comunicacao', 'criar')

  const Resultado = () => !res ? null : (
    <div className="mt-4 bg-paper-dim p-3.5 text-xs space-y-1 rounded-lg">
      {res.error ? <p className="text-red-700">{res.error}</p> : (
        <>
          <p>Processados: <b>{res.processados}</b> de {res.totalDestinatarios}{res.truncado && <span className="text-red-700"> — limite de 300 por clique: refaça com um filtro mais estreito para o restante.</span>}</p>
          {CANAIS.filter(([c]) => canais.includes(c)).map(([c, r]) => <p key={c}>{r}: {res.resultado[c].enviados} enviados, {res.resultado[c].falhas} falhas</p>)}
          {CANAIS.some(([c]) => res.resultado[c]?.falhas > 0) && <p>Veja o motivo de cada falha em <Link href="/dashboard/comunicacao/historico" className="text-blue-600 underline">Histórico de envios</Link>.</p>}
        </>
      )}
    </div>
  )

  return (
    <div className="space-y-5">
      <div className={`${ui.card} p-4 text-sm flex flex-wrap justify-between gap-2`}>
        <span>WhatsApp do gabinete: <b>{p.wppGabinete ?? 'não vinculado'}</b></span>
        <Link href="/dashboard/configuracoes/mandato" className="text-blue-600 text-xs underline">{p.wppGabinete ? 'Alterar em Perfil do Mandato' : 'Vincular em Perfil do Mandato'}</Link>
      </div>

      <div className={`${ui.card} p-5 space-y-3`}>
        <h3 className="font-semibold text-sm">Mensagem</h3>
        <div className="flex gap-4 text-sm">{CANAIS.map(([c, r]) => <label key={c} className="flex items-center gap-1.5"><input type="checkbox" checked={canais.includes(c)} onChange={() => toggle(c)} />{r}</label>)}</div>
        <select className={ui.input} value="" onChange={(e) => { const t = p.pretextos.find((x) => x.id === e.target.value); if (t) setMensagem(t.texto) }}>
          <option value="">Usar um pré-texto…</option>{p.pretextos.map((t) => <option key={t.id} value={t.id}>{t.titulo}</option>)}
        </select>
        <textarea className={ui.input} rows={4} placeholder="Mensagem * — use {{nome}} para o primeiro nome" value={mensagem} onChange={(e) => setMensagem(e.target.value)} />
        <Link href="/dashboard/comunicacao/pretextos" className="text-xs text-blue-600 underline">Gerenciar pré-textos</Link>
      </div>

      <div className={`${ui.card} p-5 space-y-3`}>
        <h3 className="font-semibold text-sm">Lista segmentada</h3>
        <div className="flex gap-2.5 flex-wrap">
          <select className={`${ui.input} max-w-[200px]`} value={filtros.bairro} onChange={(e) => setF('bairro', e.target.value)}><option value="">Todos os bairros</option>{p.bairros.map((b) => <option key={b}>{b}</option>)}</select>
          <select className={`${ui.input} max-w-[200px]`} value={filtros.municipio} onChange={(e) => setF('municipio', e.target.value)}><option value="">Todos os municípios</option>{p.municipios.map((b) => <option key={b}>{b}</option>)}</select>
          <select className={`${ui.input} max-w-[200px]`} value={filtros.tag} onChange={(e) => setF('tag', e.target.value)}><option value="">Todas as etiquetas</option>{p.tags.map((b) => <option key={b}>{b}</option>)}</select>
          <button className={ui.btnGhost} onClick={contar}>Ver quantos</button>
        </div>
        {contagem !== null && (
          <div className="bg-paper-dim p-4 rounded-lg flex justify-between items-center flex-wrap gap-3">
            <div><div className="font-mono text-[10px] uppercase text-slate-500">Contatos encontrados</div><div className="font-display text-2xl font-extrabold text-blue-600">{contagem}</div></div>
            <div className="flex gap-2"><input className={ui.input} placeholder="Nome da lista" value={nomeLista} onChange={(e) => setNomeLista(e.target.value)} /><button className={ui.btn} onClick={salvarLista}>Salvar lista</button></div>
          </div>
        )}
        <input className={ui.input} placeholder="Nome da campanha *" value={campanha} onChange={(e) => setCampanha(e.target.value)} />
        <p className="text-xs text-slate-500">Envia para {descrever(ativos).toLowerCase()} que tenham telefone/e-mail salvo (até 300 por clique).</p>
        {podeEnviar ? <button className={ui.btn} disabled={enviando} onClick={() => enviar('campanha')}>{enviando ? 'Enviando…' : 'Disparar campanha'}</button> : <p className="text-xs text-slate-500">Seu perfil não pode disparar mensagens.</p>}
        <Resultado />
      </div>

      <div className={`${ui.card} p-5 space-y-3`}>
        <h3 className="font-semibold text-sm">Mensagem individual</h3>
        <div className="grid grid-cols-3 gap-2.5">
          <input className={ui.input} placeholder="Nome" value={ind.nome} onChange={(e) => setInd({ ...ind, nome: e.target.value })} />
          <input className={ui.input} placeholder="Telefone (com DDD)" value={ind.telefone} onChange={(e) => setInd({ ...ind, telefone: e.target.value })} />
          <input className={ui.input} placeholder="E-mail" value={ind.email} onChange={(e) => setInd({ ...ind, email: e.target.value })} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {podeEnviar && <button className={ui.btn} disabled={enviando} onClick={() => enviar('individual')}>Enviar pelo sistema</button>}
          {linkWa && mensagem.trim() && <a href={linkWa} target="_blank" rel="noreferrer" className={ui.btnGhost}>Abrir no WhatsApp (sem API)</a>}
        </div>
      </div>

      <div className={`${ui.card} overflow-hidden`}>
        <div className="p-4 border-b border-line font-semibold text-sm">Listas salvas</div>
        <div className="p-4">
          {segmentos.length === 0 && <div className="text-sm text-slate-500 text-center py-4">Nenhuma lista salva ainda.</div>}
          {segmentos.map((s) => (
            <div key={s.id} className="flex justify-between items-center py-2.5 border-b border-paper-dim last:border-0">
              <div><div className="text-sm font-semibold">{s.nome}</div><div className="text-xs text-slate-500">{descrever(s.filtros)}</div></div>
              <div className="flex gap-1.5">
                <button className={ui.btnSmAzul} onClick={() => { setFiltros({ ...VAZIO, ...s.filtros }); setContagem(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Usar</button>
                {pode('comunicacao', 'excluir') && <button className={ui.btnSmVermelho} onClick={() => excluirLista(s.id)}>Excluir</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
