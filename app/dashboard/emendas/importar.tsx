'use client'
import { createClient } from '@/lib/supabase/client'

const num = (v?: string) => (v ? Number(v.replace(/[R$\s.]/g, '').replace(',', '.')) || 0 : 0)

// CSV separado por ";" (Excel pt-BR). Atualiza pela dupla número + ano.
export default function Importar() {
  async function ler(arquivo?: File) {
    if (!arquivo) return
    const [cab, ...linhas] = (await arquivo.text()).replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map((l) => l.split(';').map((v) => v.replace(/^"|"$/g, '').trim()))
    const db = createClient()
    let ok = 0
    for (const l of linhas) {
      const r: any = Object.fromEntries(cab.map((c, i) => [c.toLowerCase(), l[i]]))
      if (!r.municipio || !r.objeto) continue
      const dados = {
        numero: r.numero || null, ano: Number(r.ano) || null, municipio: r.municipio, beneficiario: r.beneficiario || null, objeto: r.objeto,
        valor: num(r.valor), empenhado: num(r.empenhado), liquidado: num(r.liquidado), pago: num(r.pago),
        status: ['Indicada', 'Em análise', 'Empenhada', 'Paga'].includes(r.status) ? r.status : 'Indicada',
      }
      const { data: ja } = dados.numero && dados.ano ? await db.from('emendas').select('id').eq('numero', dados.numero).eq('ano', dados.ano).limit(1) : { data: null }
      const { error } = ja?.length ? await db.from('emendas').update(dados).eq('id', ja[0].id) : await db.from('emendas').insert(dados)
      if (!error) ok++
    }
    alert(`${ok} de ${linhas.length} linhas gravadas.`)
    location.reload()
  }
  return <label className="text-sm">Importar planilha (CSV): <input type="file" accept=".csv" onChange={(e) => ler(e.target.files?.[0])} /></label>
}
