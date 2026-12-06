# SGP — Estado do código (reconstruído em 05/12/2026)

> Este zip foi **reconstruído a partir do `sgp-wip.zip`** (que era anterior à memória do projeto).
> **Nada aqui foi compilado ainda** — o ambiente de trabalho estava sem rede (`npm install` impossível).
> Só houve checagem de sintaxe com `tsc`. **Primeiro passo: `npm install && npm run build` e corrigir o que aparecer.**

## Como subir
1. Supabase → SQL Editor → cole **`supabase/banco-completo.sql`** inteiro → Run. (Idempotente. Os `schema.sql` e `migration-*.sql` ficam só como histórico.)
2. Variáveis de ambiente: veja `.env.example` (`CRON_SECRET` é obrigatório para os crons).
3. `git add . && git commit && git push` (use hotspot se a rede da escola bloquear) → a Vercel publica.

## Pronto (escrito, não testado)
| Área | Item |
|---|---|
| Geral | Visão geral reescrita: métricas de atendimento (aberto/andamento/finalizado), agenda do dia, próximos 7 dias, **agenda da ALESP**, **alertas clicáveis** (atendimentos com alerta, prazos fatais, documentos, proposições de prejudicialidade alta, aniversariantes) |
| Geral | Agenda, **Agenda externa** (nova: endereço, rota vinculada, link Waze) |
| Jurídico | **Proposições** reescrita (autoria/acompanhamento, ementa, resumo, prejudicialidade, temas, tramitação, observações, link ALESP, **Baixar Excel (Prejudiciais)**, botão Atualizar da ALESP, Diagnóstico) |
| Jurídico | **Modelos de Documentos**, **Comissões & Pareceres** (prazo fatal em vermelho), **Emendas** (kanban + "Avisar liderança" por WhatsApp) — novos |
| Jurídico | Documentos & Ofícios (já existia) |
| Atendimento | já existia (lista/criar/status/excluir) |
| Comunicação | Disparos (já existia), **Lembretes de aniversário** (nova tela `/dashboard/fidelizacao`), **Imprensa & Redes** (nova) |
| Eleitores | Mapa e Base (já existiam) |
| Operações | Equipe de rua, Logística, Financeiro (já existiam); **Fornecedores** (novo, CNPJ validado) |
| Configurações | **Usuários & Equipe** (+ `/api/usuarios`), **Etiquetas**, **Perfil do Mandato**, **Permissões e Perfis** (matriz), **Logs/Auditoria**, **Integrações** (só mostra se a variável existe) — novos |
| Conta | **Meus dados** (foto), **Segurança** (senha + 2FA TOTP), **Preferências** (tema, aviso de aniversariantes) — novos |
| Segurança | Todas as páginas, exceto o Mapa, agora chamam `exigir(modulo)`; o banco continua sendo a barreira real (RLS) |
| ALESP | `lib/alesp.ts`, `/api/alesp/sincronizar` (modos: diagnostico, proposicoes, agenda, tudo), cron diário `/api/cron/alesp` |
| Código | `components/Crud.tsx` + `lib/crud-config.ts`: módulos simples = 1 entrada de config + página de 3 linhas |

## Pendente / sabidamente incompleto
1. **Validar o build** (`npm install && npm run build`). Pode haver erros de tipo que o `tsc` sem dependências não enxerga.
2. **ALESP**: nomes de arquivo e de campo são palpites. Rode **Diagnóstico** (botão em Proposições, só admin; o resultado sai no console F12) e ajuste `lib/alesp.ts`. O histórico completo de tramitação (`documento_andamento`) ainda não é gravado em `proposicoes.tramitacao` — hoje só o último andamento.
3. **Atendimento ao cidadão**: a tela existente não tem responsável, alerta, observação, descrição nem botão Editar (as colunas já existem no banco). Falta a tela.
4. **Documentos & Ofícios**: falta editar o texto no sistema, campo Responsável, filtro por data de protocolo e usar Modelos. O PDF segue o ofício genérico — **compare com o modelo oficial do gabinete**.
5. **Disparos WhatsApp**: faltam histórico (`mensagens_enviadas`), pré-textos (`modelos_mensagens`), mensagem individual e uso do "Wpp do gab." (tabelas já existem).
6. **Mapa**: falta o painel de filtros; **Base de eleitores**: filtros avançados (bairro, município, etiqueta) e etiquetas nos cadastros.
7. **Aniversários**: o cron envia parabéns às 11h UTC (8h BRT); a deduplicação eleitor+atendimento está em `lib/aniversarios.ts` (não revisada).
8. **Mapa (`territorio`)** é componente de cliente sem `exigir()`; o RLS já protege os dados.
9. Tema escuro é feito por CSS global (`.dark`), não por `darkMode` do Tailwind — telas novas usam as mesmas classes e herdam.
10. **LGPD**: política de privacidade/base legal antes de dados reais. Logs não guardam CPF.

## Lembretes de segurança
- Trocar a conta `admin@admin.com`/senha fraca e qualquer chave já exposta; restringir a chave do Google Maps por domínio.
- Desativar o cadastro público no Supabase (Authentication → Providers → Email → "Allow new users to sign up" OFF).
- Na 1ª execução do SQL, **todos os usuários existentes viram administrador**; rebaixe em Usuários & Equipe.
