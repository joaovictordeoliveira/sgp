import { exigir } from '@/lib/permissoes'

export default async function HistoricoPage({ searchParams }: { searchParams: { q?: string; status?: string } }) {
  const { supabase } = await exigir('comunicacao')
  let q = supabase.from('mensagens_enviadas').select('*').order('criado_em', { ascending: false }).limit(300)
  if (searchParams.status) q = q.eq('status', searchParams.status)
  if (searchParams.q) { const t = searchParams.q.replace(/[%,()]/g, ' '); q = q.or(`nome.ilike.%${t}%,telefone.ilike.%${t}%,mensagem.ilike.%${t}%,campanha.ilike.%${t}%`) }
  const { data } = await q
  const campo = 'border border-line/70 px-3 py-2 text-sm rounded-lg'
  return (
    <main className="p-8 max-w-7xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Comunicação</div>
        <h1 className="text-2xl font-bold">Histórico de envios</h1>
        <p className="text-sm text-slate-500 mt-1">Nome, telefone, data e teor de cada mensagem enviada pelo sistema, com o motivo quando falhou (até 300 mais recentes).</p>
      </div>
      <form className="bg-white border border-line/60 rounded-xl shadow-card p-4 flex flex-wrap gap-3 mb-4">
        <input name="q" defaultValue={searchParams.q} placeholder="Nome, telefone, texto, campanha…" className={`${campo} min-w-[260px]`} />
        <select name="status" defaultValue={searchParams.status ?? ''} className={campo}><option value="">Todos</option><option value="enviado">Enviados</option><option value="falha">Falhas</option></select>
        <button className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-lg">Filtrar</button>
      </form>
      <div className="bg-white border border-line/60 rounded-xl shadow-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-wide text-slate-500"><th className="p-3">Data</th><th className="p-3">Nome</th><th className="p-3">Contato</th><th className="p-3">Canal</th><th className="p-3">Teor</th><th className="p-3">Situação</th></tr></thead>
          <tbody>
            {(data ?? []).map((m: any) => (
              <tr key={m.id} className="border-b border-paper-dim align-top">
                <td className="p-3 whitespace-nowrap">{new Date(m.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</td>
                <td className="p-3">{m.nome ?? '—'}<div className="text-[10px] text-slate-500">{m.campanha}</div></td>
                <td className="p-3">{m.telefone ?? m.email ?? '—'}</td>
                <td className="p-3">{m.canal}</td>
                <td className="p-3 max-w-md"><div className="line-clamp-3">{m.mensagem}</div></td>
                <td className="p-3">{m.status === 'enviado' ? <span className="text-green-700 font-semibold">Enviado</span> : <span className="text-red-700 font-semibold" title={m.erro ?? ''}>Falha</span>}{m.erro && <div className="text-[11px] text-slate-500 max-w-xs">{m.erro}</div>}</td>
              </tr>
            ))}
            {(data ?? []).length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-500">Nenhum envio registrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  )
}
