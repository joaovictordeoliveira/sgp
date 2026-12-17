import { exigirAdmin } from '@/lib/permissoes'

const ACOES: Record<string, string> = { INSERT: 'Criou', UPDATE: 'Alterou', DELETE: 'Excluiu' }
const campo = 'border border-line/70 px-3 py-2 text-sm rounded-lg'
const rotulo = 'block font-mono text-[9.5px] uppercase text-slate-500 mb-1'

export default async function LogsPage({ searchParams }: { searchParams: { tabela?: string; acao?: string; de?: string; ate?: string } }) {
  const { supabase } = await exigirAdmin()
  let q = supabase.from('logs_auditoria').select('*').order('criado_em', { ascending: false }).limit(300)
  if (searchParams.tabela) q = q.eq('tabela', searchParams.tabela)
  if (searchParams.acao) q = q.eq('acao', searchParams.acao)
  if (searchParams.de) q = q.gte('criado_em', searchParams.de)
  if (searchParams.ate) q = q.lte('criado_em', searchParams.ate + 'T23:59:59')
  const { data } = await q

  return (
    <main className="p-8 max-w-7xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Configurações</div>
        <h1 className="text-2xl font-bold">Logs / Auditoria</h1>
        <p className="text-sm text-slate-500 mt-1">Registro automático (gatilhos no banco) de quem criou, alterou ou excluiu. O CPF nunca é gravado aqui. Mostrando até 300 registros.</p>
      </div>
      <form className="bg-white border border-line/60 rounded-xl shadow-card p-4 flex flex-wrap gap-3 items-end mb-4">
        <label><span className={rotulo}>Tabela</span><input name="tabela" defaultValue={searchParams.tabela} placeholder="ex.: eleitores" className={campo} /></label>
        <label><span className={rotulo}>Ação</span>
          <select name="acao" defaultValue={searchParams.acao ?? ''} className={campo}><option value="">Todas</option><option value="INSERT">Criou</option><option value="UPDATE">Alterou</option><option value="DELETE">Excluiu</option></select></label>
        <label><span className={rotulo}>De</span><input type="date" name="de" defaultValue={searchParams.de} className={campo} /></label>
        <label><span className={rotulo}>Até</span><input type="date" name="ate" defaultValue={searchParams.ate} className={campo} /></label>
        <button className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-lg">Filtrar</button>
      </form>
      <div className="bg-white border border-line/60 rounded-xl shadow-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-wide text-slate-500"><th className="p-3">Quando</th><th className="p-3">Quem</th><th className="p-3">Ação</th><th className="p-3">Tabela</th><th className="p-3">Detalhes</th></tr></thead>
          <tbody>
            {(data ?? []).map((l: any) => (
              <tr key={l.id} className="border-b border-paper-dim align-top">
                <td className="p-3 whitespace-nowrap">{new Date(l.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</td>
                <td className="p-3">{l.usuario_nome ?? <span className="text-slate-300">sistema</span>}</td>
                <td className="p-3">{ACOES[l.acao] ?? l.acao}</td>
                <td className="p-3 font-mono text-xs">{l.tabela}</td>
                <td className="p-3">
                  <details><summary className="cursor-pointer text-blue-600 text-xs">ver dados</summary>
                    <pre className="text-[11px] bg-paper-dim rounded-lg p-2 mt-1 max-w-xl overflow-auto max-h-60">{JSON.stringify({ antes: l.dados_antes, depois: l.dados_depois }, null, 1)}</pre>
                  </details>
                </td>
              </tr>
            ))}
            {(data ?? []).length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Nenhum registro.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  )
}
