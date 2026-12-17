'use client'
import { lerPlanilha, numero } from '@/lib/planilha'
import { createClient } from '@/lib/supabase/client'

// Atualiza pela dupla número + ano.
export default function Importar() {
  async function ler(arquivo?: File) {
    if (!arquivo) return
    const linhas = await lerPlanilha(arquivo)
    const db = createClient()
    let ok = 0
    for (const l of linhas) {
      const r: any = l
      if (!r.municipio || !r.objeto) continue
      const dados = {
        numero: r.numero || null, ano: Number(r.ano) || null, municipio: r.municipio, beneficiario: r.beneficiario || null, objeto: r.objeto,
        valor: numero(r.valor) ?? 0, empenhado: numero(r.empenhado) ?? 0, liquidado: numero(r.liquidado) ?? 0, pago: numero(r.pago) ?? 0,
        status: ['Indicada', 'Em análise', 'Empenhada', 'Paga'].includes(r.status) ? r.status : 'Indicada',
      }
      const { data: ja } = dados.numero && dados.ano ? await db.from('emendas').select('id').eq('numero', dados.numero).eq('ano', dados.ano).limit(1) : { data: null }
      const { error } = ja?.length ? await db.from('emendas').update(dados).eq('id', ja[0].id) : await db.from('emendas').insert(dados)
      if (!error) ok++
    }
    alert(`${ok} de ${linhas.length} linhas gravadas.`)
    location.reload()
  }
  return <label className="text-sm">Importar planilha (.xlsx ou .csv): <input type="file" accept=".xlsx,.csv" onChange={(e) => ler(e.target.files?.[0])} /></label>
}
