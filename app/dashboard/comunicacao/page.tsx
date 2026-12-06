import { exigir } from '@/lib/permissoes'
import SegmentacaoTool from './segmentacao-tool'

export default async function ComunicacaoPage() {
  const { supabase } = await exigir('comunicacao')
  const [{ data: eleitores }, { data: segmentos }, { data: pretextos }, { data: mandato }] = await Promise.all([
    supabase.from('eleitores').select('bairro, municipio, tags'),
    supabase.from('segmentos').select('*').order('criado_em', { ascending: false }),
    supabase.from('modelos_mensagens').select('id, titulo, texto').order('titulo'),
    supabase.from('mandato').select('whatsapp_numero').eq('id', 1).maybeSingle(),
  ])
  const uniq = (a: (string | null | undefined)[]) => Array.from(new Set(a.filter(Boolean) as string[])).sort()
  return (
    <main className="p-8 max-w-4xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Comunicação</div>
        <h1 className="text-2xl font-bold">Disparos & Segmentação</h1>
        <p className="text-sm text-slate-500 mt-1">
          Envie para uma lista segmentada ou para uma pessoa só. Cada envio fica no Histórico, com o motivo se falhar.
          Atenção: no WhatsApp Cloud API, texto livre só chega a quem falou com o gabinete nas últimas 24 h; para iniciar conversa ou disparar em massa a Meta exige modelos de mensagem aprovados.
        </p>
      </div>
      <SegmentacaoTool
        bairros={uniq((eleitores ?? []).map((e) => e.bairro))}
        municipios={uniq((eleitores ?? []).map((e) => e.municipio))}
        tags={uniq((eleitores ?? []).flatMap((e) => e.tags ?? []))}
        totalEleitores={eleitores?.length ?? 0}
        segmentosIniciais={segmentos ?? []}
        pretextos={pretextos ?? []}
        wppGabinete={mandato?.whatsapp_numero ?? null}
      />
    </main>
  )
}
