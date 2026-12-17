import { createClient } from '@/lib/supabase/server'
import { exigir, pode } from '@/lib/permissoes'
import ImportarPlanilha from '@/components/ImportarPlanilha'
import type { Campo } from '@/lib/crud-config'
import EleitoresTable from './eleitores-table'

const COLUNAS: Campo[] = [
  { nome: 'nome', rotulo: 'Nome', obrigatorio: true },
  { nome: 'bairro', rotulo: 'Bairro', obrigatorio: true },
  { nome: 'telefone', rotulo: 'Telefone' },
  { nome: 'email', rotulo: 'E-mail' },
  { nome: 'municipio', rotulo: 'Município' },
  { nome: 'zona', rotulo: 'Zona' },
  { nome: 'endereco', rotulo: 'Endereço' },
  { nome: 'genero', rotulo: 'Gênero' },
  { nome: 'interesse', rotulo: 'Interesse' },
  { nome: 'cpf', rotulo: 'CPF' },
  { nome: 'data_nascimento', rotulo: 'Data de nascimento', tipo: 'date' },
]

export default async function EleitoresPage() {
  const ctx = await exigir('eleitores')
  const supabase = createClient()
  const { data: eleitores } = await supabase
    .from('eleitores')
    .select('*')
    .order('criado_em', { ascending: false })

  return (
    <main className="p-8 max-w-6xl">
      <div className="mb-5">
        <div className="font-mono text-[10px] uppercase tracking-wide text-slate-500 mb-1">
          Painel / Território
        </div>
        <h1 className="text-2xl font-bold">Base de Eleitores</h1>
        <p className="text-sm text-slate-500 mt-1">
          Dados reais, compartilhados por toda a equipe do gabinete.
        </p>
      </div>

      {/* Renderização inicial no servidor; interações (criar/editar/excluir)
          acontecem no client component abaixo, direto contra o Supabase. */}
      {pode(ctx, 'eleitores', 'criar') && <ImportarPlanilha tabela="eleitores" campos={COLUNAS} />}
      <EleitoresTable eleitoresIniciais={eleitores ?? []} />
    </main>
  )
}
