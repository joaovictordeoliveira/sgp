import { formatarCNPJ, validarCNPJ } from '@/lib/upload'

// Configuração declarativa dos módulos de cadastro simples (lista + formulário + exclusão).
// Para criar um módulo novo: adicione uma entrada aqui e uma página com <PaginaCrud config="..." />.

export type Campo = {
  nome: string
  rotulo: string
  tipo?: 'text' | 'textarea' | 'select' | 'date' | 'number' | 'color' | 'checkbox' | 'email' | 'tel' | 'url'
  opcoes?: string[]
  obrigatorio?: boolean
  largo?: boolean // ocupa as 2 colunas do formulário
  padrao?: any
  coluna?: boolean // aparece na tabela
  formato?: 'moeda' | 'data' | 'cor' | 'sim-nao'
  mascara?: (v: string) => string
  validar?: (v: string) => string | null
}

export type CrudConfig = {
  tabela: string
  modulo: string // chave da matriz de permissões
  titulo: string
  trilha: string
  singular: string
  ordem: { campo: string; asc: boolean }
  campos: Campo[]
  busca: string[] // campos pesquisáveis
  filtro?: { campo: string; rotulo: string } // select de filtro acima da tabela
  alertaData?: { campo: string; ignorarSe: (i: any) => boolean } // linha vermelha se a data já passou
  kanban?: { campo: string; colunas: string[]; titulo: (i: any) => string; sub: (i: any) => string }
  link?: (i: any) => { rotulo: string; href: string } | null
}

const soDigitos = (v: string) => v.replace(/\D/g, '')

function linkWhats(tel: string | null | undefined, texto: string) {
  const d = soDigitos(tel ?? '')
  if (d.length < 10) return null
  return `https://wa.me/${d.startsWith('55') ? d : '55' + d}?text=${encodeURIComponent(texto)}`
}

export const CATEGORIAS_MODELO = ['Ofícios', 'Requerimentos', 'Indicações', 'Moções', 'Projetos', 'Pareceres', 'Emendas', 'Outros']
export const TIPOS_MATERIA = ['PL', 'PLC', 'PEC', 'PDL', 'Resolução', 'Indicação', 'Moção', 'Requerimento', 'Req. de Informação']

export const CONFIGS: Record<string, CrudConfig> = {
  campanha_estoque: {
    tabela: 'campanha_estoque', modulo: 'campanha', titulo: 'Estoque de Campanha', trilha: 'Modo Campanha', singular: 'material',
    ordem: { campo: 'criado_em', asc: false }, busca: ['nome', 'categoria'],
    campos: [
      { nome: 'nome', rotulo: 'Material', coluna: true, obrigatorio: true },
      { nome: 'categoria', rotulo: 'Categoria', coluna: true, tipo: 'select', opcoes: ['Santinhos', 'Adesivos', 'Bandeiras', 'Kits', 'Outros'] },
      { nome: 'minimo', rotulo: 'Saldo mínimo', coluna: true, tipo: 'number', padrao: 0, obrigatorio: true },
    ],
  },
  campanha_movimentos: {
    tabela: 'campanha_movimentos', modulo: 'campanha', titulo: 'Movimentações', trilha: 'Modo Campanha', singular: 'movimento',
    ordem: { campo: 'criado_em', asc: false }, busca: ['item', 'regiao', 'responsavel'],
    campos: [
      { nome: 'item', rotulo: 'Material (nome igual ao do estoque)', coluna: true, obrigatorio: true },
      { nome: 'tipo', rotulo: 'Tipo', coluna: true, tipo: 'select', opcoes: ['Entrada', 'Saída', 'Transferência', 'Entrega'], padrao: 'Entrada' },
      { nome: 'quantidade', rotulo: 'Quantidade', coluna: true, tipo: 'number', obrigatorio: true },
      { nome: 'regiao', rotulo: 'Região / equipe', coluna: true },
      { nome: 'responsavel', rotulo: 'Responsável', coluna: true },
      { nome: 'data', rotulo: 'Data', coluna: true, tipo: 'date', formato: 'data', obrigatorio: true },
      { nome: 'observacao', rotulo: 'Observação', tipo: 'textarea', largo: true },
    ],
  },
  campanha_notas: {
    tabela: 'campanha_notas', modulo: 'campanha', titulo: 'Notas Fiscais e Prestação de Contas', trilha: 'Modo Campanha', singular: 'nota fiscal',
    ordem: { campo: 'data', asc: false }, busca: ['numero', 'fornecedor', 'categoria'],
    campos: [
      { nome: 'numero', rotulo: 'Número da NF', coluna: true, obrigatorio: true },
      { nome: 'fornecedor', rotulo: 'Fornecedor', coluna: true, obrigatorio: true },
      { nome: 'documento', rotulo: 'CNPJ/CPF', coluna: true },
      { nome: 'categoria', rotulo: 'Categoria de despesa', coluna: true },
      { nome: 'valor', rotulo: 'Valor (R$)', coluna: true, tipo: 'number', formato: 'moeda', obrigatorio: true },
      { nome: 'data', rotulo: 'Emissão', coluna: true, tipo: 'date', formato: 'data', obrigatorio: true },
      { nome: 'anexo_url', rotulo: 'Link do anexo', tipo: 'url', largo: true },
      { nome: 'observacao', rotulo: 'Observação', tipo: 'textarea', largo: true },
    ],
  },
  fornecedores: {
    tabela: 'fornecedores', modulo: 'fornecedores', titulo: 'Fornecedores & Prestadores', trilha: 'Painel / Operações',
    singular: 'fornecedor', ordem: { campo: 'razao_social', asc: true },
    busca: ['razao_social', 'nome_fantasia', 'cnpj', 'categoria', 'contato'],
    filtro: { campo: 'categoria', rotulo: 'Todas as categorias' },
    campos: [
      { nome: 'razao_social', rotulo: 'Razão social', obrigatorio: true, coluna: true, largo: true },
      { nome: 'nome_fantasia', rotulo: 'Nome fantasia' },
      { nome: 'cnpj', rotulo: 'CNPJ', coluna: true, mascara: formatarCNPJ, validar: (v) => (!v || validarCNPJ(v) ? null : 'CNPJ inválido.') },
      { nome: 'categoria', rotulo: 'Categoria', coluna: true },
      { nome: 'contato', rotulo: 'Pessoa de contato' },
      { nome: 'telefone', rotulo: 'Telefone', tipo: 'tel', coluna: true },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email' },
      { nome: 'observacao', rotulo: 'Observação', tipo: 'textarea', largo: true },
      { nome: 'ativo', rotulo: 'Ativo', tipo: 'checkbox', padrao: true, coluna: true, formato: 'sim-nao' },
    ],
  },
  etiquetas: {
    tabela: 'etiquetas', modulo: 'etiquetas', titulo: 'Etiquetas & Categorias', trilha: 'Painel / Configurações',
    singular: 'etiqueta', ordem: { campo: 'nome', asc: true }, busca: ['nome'],
    campos: [
      { nome: 'nome', rotulo: 'Nome', obrigatorio: true, coluna: true },
      { nome: 'cor', rotulo: 'Cor', tipo: 'color', padrao: '#3E72C0', coluna: true, formato: 'cor' },
    ],
  },
  modelos: {
    tabela: 'modelos_documentos', modulo: 'modelos', titulo: 'Modelos de Documentos', trilha: 'Painel / Jurídico',
    singular: 'modelo', ordem: { campo: 'titulo', asc: true }, busca: ['titulo', 'categoria', 'conteudo'],
    filtro: { campo: 'categoria', rotulo: 'Todos os tópicos' },
    campos: [
      { nome: 'titulo', rotulo: 'Título', obrigatorio: true, coluna: true },
      { nome: 'categoria', rotulo: 'Tópico', tipo: 'select', opcoes: CATEGORIAS_MODELO, padrao: 'Outros', coluna: true },
      { nome: 'conteudo', rotulo: 'Texto do modelo (use {{campo}} para trechos a preencher)', tipo: 'textarea', largo: true },
      { nome: 'ativo', rotulo: 'Ativo', tipo: 'checkbox', padrao: true, coluna: true, formato: 'sim-nao' },
    ],
  },
  comissoes: {
    tabela: 'comissoes_pareceres', modulo: 'comissoes', titulo: 'Comissões & Pareceres', trilha: 'Painel / Jurídico',
    singular: 'parecer', ordem: { campo: 'prazo_fatal', asc: true }, busca: ['ementa', 'numero', 'comissao', 'autor'],
    filtro: { campo: 'status', rotulo: 'Todos os status' },
    alertaData: { campo: 'prazo_fatal', ignorarSe: (i) => ['Parecer entregue', 'Voto em separado', 'Arquivado'].includes(i.status) },
    campos: [
      { nome: 'tipo_materia', rotulo: 'Tipo da matéria', tipo: 'select', opcoes: TIPOS_MATERIA, coluna: true },
      { nome: 'numero', rotulo: 'Número', coluna: true },
      { nome: 'ementa', rotulo: 'Ementa', tipo: 'textarea', obrigatorio: true, largo: true, coluna: true },
      { nome: 'autor', rotulo: 'Autor' },
      { nome: 'comissao', rotulo: 'Comissão', obrigatorio: true, coluna: true },
      { nome: 'data_designacao', rotulo: 'Data de designação', tipo: 'date' },
      { nome: 'prazo_fatal', rotulo: 'Prazo fatal', tipo: 'date', coluna: true, formato: 'data' },
      { nome: 'status', rotulo: 'Status', tipo: 'select', opcoes: ['Designado', 'Em elaboração', 'Parecer entregue', 'Voto em separado', 'Arquivado'], padrao: 'Designado', coluna: true },
      { nome: 'parecer', rotulo: 'Minuta do parecer', tipo: 'textarea', largo: true },
      { nome: 'voto_separado', rotulo: 'Voto em separado', tipo: 'textarea', largo: true },
    ],
  },
  imprensa: {
    tabela: 'imprensa_itens', modulo: 'imprensa', titulo: 'Imprensa & Redes Sociais', trilha: 'Painel / Comunicação',
    singular: 'item', ordem: { campo: 'data', asc: false }, busca: ['titulo', 'canal', 'conteudo'],
    filtro: { campo: 'tipo', rotulo: 'Todos os tipos' },
    campos: [
      { nome: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: ['post', 'clipping', 'nota', 'discurso'], padrao: 'post', coluna: true, obrigatorio: true },
      { nome: 'titulo', rotulo: 'Título', obrigatorio: true, coluna: true, largo: true },
      { nome: 'canal', rotulo: 'Canal / veículo', coluna: true },
      { nome: 'data', rotulo: 'Data', tipo: 'date', coluna: true, formato: 'data' },
      { nome: 'status', rotulo: 'Status (ex.: pauta, aprovado, publicado)' },
      { nome: 'url', rotulo: 'Link', tipo: 'url' },
      { nome: 'conteudo', rotulo: 'Conteúdo', tipo: 'textarea', largo: true },
    ],
  },
  pretextos: {
    tabela: 'modelos_mensagens', modulo: 'comunicacao', titulo: 'Pré-textos de mensagem', trilha: 'Painel / Comunicação',
    singular: 'pré-texto', ordem: { campo: 'titulo', asc: true }, busca: ['titulo', 'texto'],
    campos: [
      { nome: 'titulo', rotulo: 'Título', obrigatorio: true, coluna: true },
      { nome: 'texto', rotulo: 'Texto (use {{nome}} para o primeiro nome do contato)', tipo: 'textarea', obrigatorio: true, largo: true, coluna: true },
    ],
  },
  emendas: {
    tabela: 'emendas', modulo: 'emendas', titulo: 'Emendas Parlamentares', trilha: 'Painel / Jurídico',
    singular: 'emenda', ordem: { campo: 'criado_em', asc: false }, busca: ['municipio', 'beneficiario', 'objeto', 'numero'],
    kanban: {
      campo: 'status', colunas: ['Indicada', 'Em análise', 'Empenhada', 'Paga'],
      titulo: (i) => `${i.municipio} — ${i.beneficiario || i.objeto}`,
      sub: (i) => [i.numero && `Nº ${i.numero}`, i.valor != null && Number(i.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })].filter(Boolean).join(' · '),
    },
    link: (i) => {
      const href = linkWhats(i.lideranca_telefone, `Olá${i.lideranca_nome ? ', ' + i.lideranca_nome : ''}! Atualização da emenda para ${i.municipio} (${i.objeto}): situação atual — ${i.status}.`)
      return href ? { rotulo: 'Avisar liderança', href } : null
    },
    campos: [
      { nome: 'numero', rotulo: 'Número' },
      { nome: 'ano', rotulo: 'Ano', tipo: 'number' },
      { nome: 'municipio', rotulo: 'Município', obrigatorio: true },
      { nome: 'beneficiario', rotulo: 'Beneficiário' },
      { nome: 'objeto', rotulo: 'Objeto', tipo: 'textarea', obrigatorio: true, largo: true },
      { nome: 'valor', rotulo: 'Valor (R$)', tipo: 'number' },
      { nome: 'status', rotulo: 'Status', tipo: 'select', opcoes: ['Indicada', 'Em análise', 'Empenhada', 'Paga'], padrao: 'Indicada' },
      { nome: 'empenhado', rotulo: 'Empenhado (R$)', tipo: 'number' },
      { nome: 'liquidado', rotulo: 'Liquidado (R$)', tipo: 'number' },
      { nome: 'pago', rotulo: 'Pago (R$)', tipo: 'number' },
      { nome: 'lideranca_nome', rotulo: 'Liderança local' },
      { nome: 'lideranca_telefone', rotulo: 'Telefone da liderança', tipo: 'tel' },
      { nome: 'observacao', rotulo: 'Observação', tipo: 'textarea', largo: true },
    ],
  },
}
