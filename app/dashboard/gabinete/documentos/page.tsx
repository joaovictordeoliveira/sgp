import { exigir } from '@/lib/permissoes'
import DocumentosTable from './documentos-table'

export default async function DocumentosPage() {
  const { supabase } = await exigir('documentos')
  const [{ data }, { data: equipe }, { data: modelos }] = await Promise.all([
    supabase.from('documentos').select('*').order('data', { ascending: false }).order('criado_em', { ascending: false }),
    supabase.from('perfis').select('nome').eq('ativo', true).order('nome'),
    supabase.from('modelos_documentos').select('id, titulo, categoria, conteudo').eq('ativo', true).order('titulo'),
  ])
  return (
    <main className="p-8 max-w-[1400px]">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">Painel / Jurídico</div>
        <h1 className="text-2xl font-bold">Documentos &amp; Ofícios</h1>
        <p className="text-sm text-slate-500 mt-1">Crie a partir de um modelo, edite o texto aqui mesmo e gere o PDF no padrão do gabinete.</p>
      </div>
      <DocumentosTable dadosIniciais={data ?? []} equipe={(equipe ?? []).map((e) => e.nome)} modelos={modelos ?? []} />
    </main>
  )
}
