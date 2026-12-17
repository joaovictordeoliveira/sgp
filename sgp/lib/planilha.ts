export type Linha = Record<string, string>
export const chave = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')

export function numero(v?: string) {
  let s = (v ?? '').replace(/[R$\s]/g, '')
  if (s.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  return s && !isNaN(Number(s)) ? Number(s) : null
}
export function dataISO(v?: string) {
  const br = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v ?? '')
  if (br) return `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`
  return /^\d{4}-\d{2}-\d{2}/.test(v ?? '') ? v!.slice(0, 10) : null
}

/** Lê .xlsx ou .csv; a primeira linha é o cabeçalho. */
export async function lerPlanilha(arquivo: File): Promise<Linha[]> {
  let tabela: string[][] = []
  if (/\.xlsx$/i.test(arquivo.name)) {
    const ExcelJS = (await import('exceljs')).default
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(await arquivo.arrayBuffer())
    wb.worksheets[0].eachRow((row) => {
      const l: string[] = []
      row.eachCell({ includeEmpty: true }, (c, i) => { l[i - 1] = c.value instanceof Date ? c.value.toISOString().slice(0, 10) : typeof c.value === 'number' ? String(c.value) : c.text.trim() })
      tabela.push(l)
    })
  } else {
    const txt = (await arquivo.text()).replace(/^\uFEFF/, '')
    const sep = txt.split('\n')[0].includes(';') ? ';' : ','
    tabela = txt.split(/\r?\n/).filter(Boolean).map((l) => l.split(new RegExp(`${sep}(?=(?:[^"]*"[^"]*")*[^"]*$)`)).map((v) => v.trim().replace(/^"|"$/g, '').replace(/""/g, '"')))
  }
  const [cab = [], ...linhas] = tabela
  return linhas.map((l) => Object.fromEntries(Array.from(cab, (c, i) => [chave(c ?? ''), l[i] ?? ''])))
}
