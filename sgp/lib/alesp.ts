// Integração com os Dados Abertos da ALESP (somente servidor).
// ATENÇÃO: os nomes de arquivo e de campo abaixo foram INFERIDOS (não foi possível baixar os XMLs reais).
// Por isso a leitura é tolerante e há um modo diagnóstico — rode-o primeiro e ajuste, se preciso.
import sax from 'sax'
import unzipper from 'unzipper'
import { Readable } from 'stream'

const BASE = 'https://www.al.sp.gov.br/repositorioDados'
export const URLS = {
  andamentoAtual: process.env.ALESP_URL_ANDAMENTO_ATUAL || `${BASE}/processo_legislativo/documento_andamento_atual.zip`,
  andamento: process.env.ALESP_URL_ANDAMENTO || `${BASE}/processo_legislativo/documento_andamento.zip`,
  agenda: process.env.ALESP_URL_AGENDA || `${BASE}/agenda/agenda_eventos.zip`,
}

export type Registro = Record<string, string>

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

/** Primeiro campo cujo nome (sem acento/maiúscula/símbolos) contém algum dos padrões. */
export function campo(r: Registro, ...padroes: string[]): string {
  const chaves = Object.keys(r)
  for (const p of padroes) {
    const exata = chaves.find((k) => norm(k) === norm(p))
    if (exata && r[exata]) return r[exata]
  }
  for (const p of padroes) {
    const parcial = chaves.find((k) => norm(k).includes(norm(p)))
    if (parcial && r[parcial]) return r[parcial]
  }
  return ''
}

async function baixar(url: string): Promise<Buffer> {
  const resp = await fetch(url, { headers: { 'User-Agent': 'SGP-gabinete/1.0' }, cache: 'no-store' })
  if (!resp.ok) throw new Error(`ALESP respondeu ${resp.status} para ${url}`)
  return Buffer.from(await resp.arrayBuffer())
}

/**
 * Lê o primeiro .xml do ZIP em streaming. Cada filho direto da raiz vira um registro
 * (campo → texto). `aceitar` filtra registros sem guardá-los na memória; `max` limita a quantidade.
 */
export async function lerRegistros(url: string, opts: { aceitar?: (r: Registro) => boolean; max?: number } = {}): Promise<Registro[]> {
  const buf = await baixar(url)
  const dir = await unzipper.Open.buffer(buf)
  const arq = dir.files.find((f) => f.path.toLowerCase().endsWith('.xml'))
  if (!arq) throw new Error('O ZIP da ALESP não contém arquivo .xml.')

  return new Promise<Registro[]>((resolve, reject) => {
    const out: Registro[] = []
    const parser = sax.createStream(true, { trim: true })
    let prof = 0
    let atual: Registro | null = null
    let tag = ''
    let texto = ''
    let parou = false

    parser.on('opentag', (n) => {
      prof++
      if (prof === 2) atual = {}
      else if (prof === 3 && atual) { tag = n.name; texto = '' }
      // atributos do registro também valem como campos
      if (prof === 2 && atual) for (const [k, v] of Object.entries(n.attributes)) atual[k] = String(v)
    })
    parser.on('text', (t) => { if (prof === 3) texto += t })
    parser.on('cdata', (t) => { if (prof === 3) texto += t })
    parser.on('closetag', () => {
      if (prof === 3 && atual && tag) atual[tag] = texto.trim()
      if (prof === 2 && atual) {
        if (!opts.aceitar || opts.aceitar(atual)) out.push(atual)
        atual = null
        if (opts.max && out.length >= opts.max && !parou) { parou = true; resolve(out) }
      }
      prof--
    })
    parser.on('error', (e) => { if (!parou) reject(e) })
    parser.on('end', () => { if (!parou) resolve(out) })

    arq.stream().on('error', reject).pipe(parser)
  })
}

export async function diagnostico() {
  const resultado: Record<string, any> = {}
  for (const [nome, url] of Object.entries(URLS)) {
    try {
      const r = await lerRegistros(url, { max: 3 })
      resultado[nome] = { url, campos: r[0] ? Object.keys(r[0]) : [], amostra: r.slice(0, 2) }
    } catch (e: any) { resultado[nome] = { url, erro: e.message } }
  }
  return resultado
}

const dataISO = (s: string) => {
  if (!s) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s) ?? null
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  const b = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s)
  return b ? `${b[3]}-${b[2]}-${b[1]}` : null
}

/** Atualiza etapa/último andamento das proposições que têm alesp_id. */
export async function sincronizarProposicoes(admin: any) {
  const { data: props } = await admin.from('proposicoes').select('id, alesp_id').not('alesp_id', 'is', null)
  const ids = new Set<string>((props ?? []).map((p: any) => String(p.alesp_id)))
  if (ids.size === 0) return { atualizadas: 0, aviso: 'Nenhuma proposição com ID da ALESP cadastrado.' }

  const regs = await lerRegistros(URLS.andamentoAtual, { aceitar: (r) => ids.has(campo(r, 'IdDocumento', 'idDoc', 'documento')) })
  const porDoc = new Map<string, Registro>()
  for (const r of regs) porDoc.set(campo(r, 'IdDocumento', 'idDoc', 'documento'), r)

  let atualizadas = 0
  for (const p of props ?? []) {
    const r = porDoc.get(String(p.alesp_id))
    if (!r) continue
    const { error } = await admin.from('proposicoes').update({
      etapa_atual: campo(r, 'Etapa', 'Fase', 'Situacao') || null,
      ultimo_andamento: campo(r, 'Andamento', 'Descricao', 'Texto', 'Despacho') || null,
      ultimo_andamento_data: dataISO(campo(r, 'DataAndamento', 'Data')),
      alesp_sincronizado_em: new Date().toISOString(),
    }).eq('id', p.id)
    if (!error) atualizadas++
  }
  return { atualizadas, encontradas: porDoc.size, procuradas: ids.size }
}

/** Atualiza a tabela agenda_alesp (eventos da Assembleia). */
export async function sincronizarAgenda(admin: any) {
  const regs = await lerRegistros(URLS.agenda, { max: 3000 })
  const linhas = regs.map((r, i) => ({
    ext_id: campo(r, 'IdEvento', 'Id', 'codigo') || `${campo(r, 'Data')}-${i}`,
    titulo: campo(r, 'Titulo', 'Evento', 'Descricao', 'Assunto', 'Nome') || 'Evento da ALESP',
    data: dataISO(campo(r, 'Data', 'DataInicio', 'DataEvento')),
    hora: campo(r, 'Hora', 'Horario', 'HoraInicio') || null,
    local: campo(r, 'Local', 'Sala', 'Plenario') || null,
    url: campo(r, 'Link', 'Url') || null,
    atualizado_em: new Date().toISOString(),
  })).filter((l) => l.data)
  if (linhas.length === 0) return { gravados: 0, aviso: 'Nenhum evento reconhecido — rode o diagnóstico e ajuste os nomes de campo em lib/alesp.ts.' }
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await admin.from('agenda_alesp').upsert(linhas.slice(i, i + 500), { onConflict: 'ext_id' })
    if (error) throw new Error(error.message)
  }
  return { gravados: linhas.length }
}

const REPO = `${BASE}/processo_legislativo`
const idDoc = (r: Registro) => campo(r, 'IdDocumento', 'idDoc')

/** Base pesquisável: proposituras + autores + situação atual, e leis. Nomes de campo ainda não validados com os XMLs. */
export async function sincronizarBase(admin: any) {
  const minimo = Number(process.env.ALESP_ANO_MINIMO) || new Date().getFullYear() - 3
  const ano = (r: Registro) => Number(campo(r, 'AnoLegislativo', 'Ano') || (dataISO(campo(r, 'DtEntradaSistema', 'Data')) ?? '').slice(0, 4))
  const props = await lerRegistros(`${REPO}/proposituras.zip`, { aceitar: (r) => ano(r) >= minimo })
  const ids = new Set(props.map(idDoc))
  const autores = new Map<string, string[]>()
  for (const r of await lerRegistros(`${REPO}/documento_autor.zip`, { aceitar: (r) => ids.has(idDoc(r)) }))
    autores.set(idDoc(r), [...(autores.get(idDoc(r)) ?? []), campo(r, 'NomeAutor', 'Autor')])
  const atual = new Map((await lerRegistros(URLS.andamentoAtual, { aceitar: (r) => ids.has(idDoc(r)) })).map((r) => [idDoc(r), r]))
  const NATUREZA: Record<string, string> = { '1': 'PL', '2': 'PLC', '3': 'PEC' }
  const linhas: any[] = props.filter(idDoc).map((r) => {
    const a = atual.get(idDoc(r))
    return {
      alesp_id: idDoc(r), tipo: campo(r, 'SgNatureza', 'Natureza') || NATUREZA[campo(r, 'IdNatureza')] || 'Outros',
      numero: campo(r, 'NroLegislativo', 'Numero'), ano: ano(r), autor: (autores.get(idDoc(r)) ?? []).join(', '),
      ementa: campo(r, 'Ementa'), palavras: campo(r, 'PalavraChave', 'Indexacao'),
      status: a ? campo(a, 'Etapa', 'Andamento', 'Descricao') : null, status_data: a ? dataISO(campo(a, 'DataAndamento', 'Data')) : null,
      url: `https://www.al.sp.gov.br/propositura/?id=${idDoc(r)}`, atualizado_em: new Date().toISOString(),
    }
  })
  let avisoLeis: string | undefined
  try {
    const leis = await lerRegistros(process.env.ALESP_URL_NORMAS || `${BASE}/legislacao/legislacao_normas.zip`, { aceitar: (r) => ano(r) >= minimo })
    for (const r of leis) {
      const id = campo(r, 'IdNorma', 'Id')
      if (id) linhas.push({ alesp_id: `lei-${id}`, tipo: 'Lei/Norma', numero: campo(r, 'NumNorma', 'Numero'), ano: ano(r), autor: '', ementa: campo(r, 'Ementa'), palavras: campo(r, 'PalavraChave', 'Indexacao'), url: campo(r, 'URL', 'Link') || null, atualizado_em: new Date().toISOString() })
    }
  } catch (e: any) { avisoLeis = e.message }
  for (let i = 0; i < linhas.length; i += 500) {
    const { error } = await admin.from('alesp_materias').upsert(linhas.slice(i, i + 500), { onConflict: 'alesp_id' })
    if (error) throw new Error(error.message)
  }
  // Histórico completo apenas das proposições acompanhadas pelo gabinete.
  const { data: acomp } = await admin.from('proposicoes').select('alesp_id').not('alesp_id', 'is', null)
  const meus = new Set((acomp ?? []).map((p: any) => String(p.alesp_id)))
  let movimentos = 0
  if (meus.size) {
    const movs = (await lerRegistros(URLS.andamento, { aceitar: (r) => meus.has(idDoc(r)) }))
      .map((r) => ({ alesp_id: idDoc(r), data: dataISO(campo(r, 'DataAndamento', 'Data')), descricao: campo(r, 'Andamento', 'Descricao', 'Etapa') }))
      .filter((m) => m.descricao && m.data)
    const { error } = await admin.from('alesp_movimentacoes').upsert(movs, { onConflict: 'alesp_id,data,descricao', ignoreDuplicates: true })
    if (error) throw new Error(error.message)
    movimentos = movs.length
  }
  return { gravados: linhas.length, movimentos, avisoLeis }
}
