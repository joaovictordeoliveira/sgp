'use client'
import { createClient } from '@/lib/supabase/client'
import { chave, dataISO, lerPlanilha, numero } from '@/lib/planilha'
import type { Campo } from '@/lib/crud-config'

export default function ImportarPlanilha({ tabela, campos }: { tabela: string; campos: Campo[] }) {
  async function importar(arquivo?: File) {
    if (!arquivo) return
    const db = createClient()
    const { data: { user } } = await db.auth.getUser()
    const linhas = await lerPlanilha(arquivo)
    const validas: any[] = []
    for (const l of linhas) {
      const r: any = { criado_por: user?.id }
      let ok = true
      for (const c of campos) {
        const v = l[chave(c.nome)] || l[chave(c.rotulo)] || ''
        const valor = c.tipo === 'number' ? numero(v) : c.tipo === 'date' ? dataISO(v) : c.tipo === 'checkbox' ? (v ? /^(sim|s|1|true)$/i.test(v) : !!c.padrao)
          : c.tipo === 'select' ? (c.opcoes?.includes(v) ? v : c.padrao ?? null) : v || null
        if ((c.obrigatorio && (valor === null || valor === '')) || (v && c.validar?.(v))) ok = false
        if (valor !== null) r[c.nome] = valor
      }
      if (ok) validas.push(r)
    }
    if (!validas.length) return alert(`Nenhuma linha válida. Colunas obrigatórias: ${campos.filter((c) => c.obrigatorio).map((c) => c.nome).join(', ')}.`)
    if (!confirm(`Importar ${validas.length} de ${linhas.length} linhas? Importar o mesmo arquivo de novo duplica os registros.`)) return
    for (let i = 0; i < validas.length; i += 500) {
      const { error } = await db.from(tabela).insert(validas.slice(i, i + 500), { defaultToNull: false })
      if (error) return alert(`Parou após ${i} linhas: ${error.message}`)
    }
    location.reload()
  }
  const modelo = 'data:text/csv;charset=utf-8,%EF%BB%BF' + encodeURIComponent(campos.map((c) => c.nome).join(';'))
  return (
    <div className="text-sm flex flex-wrap items-center gap-3 my-2">
      <label>Importar planilha (.xlsx ou .csv): <input type="file" accept=".xlsx,.csv" onChange={(e) => { importar(e.target.files?.[0]); e.target.value = '' }} /></label>
      <a className="underline" download={`modelo-${tabela}.csv`} href={modelo}>Baixar modelo</a>
    </div>
  )
}
