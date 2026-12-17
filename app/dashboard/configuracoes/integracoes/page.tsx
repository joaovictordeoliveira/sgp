import PowerBI from './powerbi'
import { exigirAdmin } from '@/lib/permissoes'

const GRUPOS: { titulo: string; obs: string; vars: string[] }[] = [
  { titulo: 'Supabase', obs: 'Banco, login e arquivos.', vars: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'] },
  { titulo: 'Google Maps', obs: 'Mapa eleitoral e geocodificação. Restrinja a chave por domínio.', vars: ['NEXT_PUBLIC_GOOGLE_MAPS_KEY'] },
  { titulo: 'WhatsApp Cloud API (Meta)', obs: 'Disparo em massa exige modelos de mensagem aprovados pela Meta; texto livre só dentro da janela de 24 h.', vars: ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'] },
  { titulo: 'E-mail (Resend)', obs: 'Envio de e-mails.', vars: ['RESEND_API_KEY', 'RESEND_FROM_EMAIL'] },
  { titulo: 'SMS (Twilio)', obs: 'Envio de SMS.', vars: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM_NUMBER'] },
  { titulo: 'Rotinas automáticas (cron)', obs: 'Parabéns de aniversário e sincronização diária da ALESP.', vars: ['CRON_SECRET'] },
  { titulo: 'ALESP — dados abertos (opcional)', obs: 'Sobrescreve as URLs padrão dos arquivos XML.', vars: ['ALESP_URL_ANDAMENTO_ATUAL', 'ALESP_URL_ANDAMENTO', 'ALESP_URL_AGENDA'] },
]

export default async function IntegracoesPage() {
  await exigirAdmin()
  return (
    <main className="p-8 max-w-4xl">
      <PowerBI />
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Configurações</div>
        <h1 className="text-2xl font-bold">Integrações</h1>
        <p className="text-sm text-slate-500 mt-1">Mostra apenas se cada variável está preenchida no servidor; os valores nunca aparecem aqui. Para alterar: Vercel → Settings → Environment Variables (e faça Redeploy).</p>
      </div>
      <div className="space-y-4">
        {GRUPOS.map((g) => {
          const ok = g.vars.map((v) => ({ v, ok: !!process.env[v] }))
          const todas = ok.every((x) => x.ok)
          return (
            <div key={g.titulo} className="bg-white border border-line/60 rounded-xl shadow-card p-5">
              <div className="flex justify-between items-start gap-3">
                <div><h2 className="font-semibold">{g.titulo}</h2><p className="text-xs text-slate-500 mt-0.5">{g.obs}</p></div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${todas ? 'bg-green-100 text-green-800' : ok.some((x) => x.ok) ? 'bg-amber-100 text-amber-800' : 'bg-paper-dim text-slate-500'}`}>{todas ? 'Configurado' : ok.some((x) => x.ok) ? 'Parcial' : 'Não configurado'}</span>
              </div>
              <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1 font-mono text-[11px]">
                {ok.map((x) => <li key={x.v} className="flex justify-between"><span>{x.v}</span><span className={x.ok ? 'text-green-700' : 'text-slate-300'}>{x.ok ? '✔' : '—'}</span></li>)}
              </ul>
            </div>
          )
        })}
      </div>
    </main>
  )
}
