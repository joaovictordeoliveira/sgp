# SGP v7 — estado em 17/12/2026

**Pedido:** no lugar da pesquisa própria, mostrar em Projetos e Leis uma janela com https://www.al.sp.gov.br/processo-legislativo/

## Alterado
- Aba **Consultar na ALESP** com a página oficial embutida e link "Abrir em nova aba". Não foi testado se o site permite ser embutido.
- Removidos a pesquisa própria, o botão Acompanhar e a importação da base de leis. Para acompanhar um projeto, use o cadastro em "Do gabinete" com o link ou ID da ALESP.
- A sincronização continua só para o histórico das proposições acompanhadas.
- Se copiar por cima do repositório, apague `gabinete/proposicoes/pesquisa.tsx`, `gabinete/proposicoes/acompanhar.tsx` e `legislacao/sincronizar.tsx` (em `app/dashboard/`).

---
# SGP v6 — estado em 17/12/2026

**Pedido:** tudo da ALESP vir de https://www.al.sp.gov.br/ e remover os botões de importar planilha e baixar modelo.

## Alterado
- ALESP: todos os dados vêm dos dados abertos em `www.al.sp.gov.br/repositorioDados`. As variáveis `ALESP_URL_*` deixaram de existir (podem ser apagadas na Vercel).
- Endereço do arquivo de leis (`legislacao/legislacao_normas.zip`) confirmado no portal; os nomes dos campos dentro dos XMLs ainda não foram validados.
- Links para o site e a legislação da ALESP na pesquisa.
- Importação por planilha removida de eleitores, cadastros, campanha e emendas. Cadastro volta a ser pelo formulário.
- Se copiar por cima do repositório, apague `components/ImportarPlanilha.tsx`, `lib/planilha.ts` e `app/dashboard/emendas/importar.tsx`.

---
# Correção de deploy — 17/12/2026
O build da Vercel falhou em `./sgp/app/...`: havia uma pasta `sgp/` dentro do repositório. O conteúdo dela deve ficar na raiz do projeto. Agora o zip vem sem essa pasta. Código igual ao v5.

---
# SGP v5 — estado em 17/12/2026

**Pedido:** corrigir erro do Modo Campanha, levar Operações para a campanha, explicar integrações, importar por planilha, unir Proposições com Leis e PLs e usar o link do Power BI.

## Fazer agora
Rodar `supabase/migration-7.sql` no SQL Editor do Supabase e publicar o código.

## Alterado
- Erro `column reference "ativo" is ambiguous` corrigido (SQL).
- Equipe de rua, Logística, Financeiro e Fornecedores só aparecem e abrem com o Modo Campanha ligado.
- **Projetos e Leis:** uma área com duas abas (Do gabinete / Pesquisar na ALESP) e botão Acompanhar.
- Importação .xlsx/.csv com modelo para baixar: eleitores, cadastros simples, campanha e emendas.
- Power BI do gabinete como padrão nas Emendas (link em Integrações substitui). É um link público.

## Integrações (Vercel → projeto → Settings → Environment Variables → salvar → Deployments → Redeploy)
| Serviço | Variáveis | Onde pegar |
|---|---|---|
| Rotinas (cron) | `CRON_SECRET` | invente uma senha longa e aleatória |
| E-mail | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | resend.com; o domínio do remetente precisa ser verificado |
| WhatsApp | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | developers.facebook.com → app → WhatsApp → Configuração da API (use token permanente) |
| SMS | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` | painel da Twilio (pago) |
| ALESP | nenhuma | opcional, só se as URLs mudarem |

Nunca coloque essas chaves no GitHub.

## Limites
- Não testado com Supabase real. A lista de eleitores pode mostrar só 1000 por vez (limite padrão do Supabase).
- Importar o mesmo arquivo duas vezes duplica (exceto emendas com número e ano).

---
# SGP v4 — estado em 17/12/2026

**Pedido:** continuar as alterações, mudar o design para tema escuro com azul e criar uma conta de administrador.

## Criar a conta admin
1. Rodar o `supabase/banco-completo.sql` no Supabase.
2. Preencher `.env.local` com `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
3. `npm install` e `npm run criar-admin` (Node 20.6 ou mais novo).

O e-mail é `admin@admin.com` (mude com `ADMIN_EMAIL`). A senha é gerada e mostrada no terminal (ou defina `ADMIN_SENHA`). Se a conta já existir, a senha é redefinida.

## Alterado nesta versão
- Tema escuro azul como padrão (o claro continua em Preferências), login e menu lateral redesenhados.
- Menu recolhível no celular.
- `scripts/criar-admin.mjs` novo.
- Build conferido; visual e script não testados em navegador nem com Supabase real.

---
# SGP v3 — estado em 17/12/2026

**Pedido:** evoluir o sgp-v2 (PWA, RBAC, módulos mantidos) com base ALESP, Emendas Impositivas com Power BI, Modo Campanha oculto e login obrigatório. A cada pedido, entregar somente o zip completo e este arquivo atualizado.

**Build:** `npm run build` passou (Next atualizado para 14.2.35). Nada testado com Supabase real; SQL novo não executado.

## Para subir
Rodar `supabase/migration-6.sql` (ou o `banco-completo.sql`) no SQL Editor, salvar o Perfil do Mandato e publicar.

## Alterado nesta versão
- **/dashboard/legislacao:** busca por número, ano, tipo, autor, ementa e status; botão de sincronizar; movimentações dos últimos 7 dias. Cron diário atualizado.
- **/dashboard/emendas:** embed Power BI (link em Integrações), tabela com previsto/empenhado/liquidado/pago, filtros, importação CSV (`numero;ano;municipio;beneficiario;objeto;valor;empenhado;liquidado;pago;status`); kanban mantido.
- **Modo Campanha:** Configurações → Modo Campanha (Admin/Chefe de Gabinete, confirmação e log). Estoque, movimentações, notas fiscais e CSV. Ocultos e bloqueados quando desligado. Liberar o módulo `campanha` na matriz de permissões.
- **Login:** já exigido pelo middleware (com 2FA) e as APIs já verificavam usuário ou CRON_SECRET; sem mudança.

## Pendente
- Validar nomes de campos dos XMLs da ALESP. URLs de proposituras, autores e andamento confirmadas no portal; a de leis (`legislacao_normas.zip`) é suposta.
- A base não é completa por padrão: importa a partir de `ALESP_ANO_MINIMO` (ano atual − 3). Carga grande pode passar dos 60 s da Vercel.
- Palavras-chave só se vierem no XML; histórico de tramitação só das proposições acompanhadas.
- Importação de emendas aceita CSV, não .xlsx; não aceita `;` dentro de um campo.
- Power BI "Publicar na Web" é público; não usar com dados restritos.
- Notas: anexo por link (sem upload) e fornecedor digitado (sem vínculo com o cadastro). Conferir exigências do TSE antes de usar como prestação de contas.
- Campanha sem comitês.
- A referência ao TCC não foi aplicada.

---
# Histórico anterior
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
3. ~~Atendimento ao cidadão~~ — **feito**: responsável, descrição, observação, alerta (aparece na Visão geral), histórico do cidadão, CPF validado, filtros.
4. ~~Documentos & Ofícios~~ — **feito**: editar texto, modelos, responsável, filtro por data de protocolo, prazo, PDF com dados do mandato. O PDF segue um ofício institucional genérico — **compare com o modelo oficial do gabinete** (`lib/pdf/oficio-template.tsx`).
5. ~~Disparos WhatsApp~~ — **feito**: pré-textos, mensagem individual (API ou wa.me), histórico com motivo da falha, filtros bairro/município/etiqueta, `{{nome}}`, "Wpp do gab." exibido. A rota agora exige permissão de *criar* em Comunicação (antes qualquer logado podia disparar). Limite de 300/clique. **A Meta exige modelos aprovados para iniciar conversa**: o envio de texto livre pode falhar fora da janela de 24 h — o motivo aparece no histórico.
6. **Mapa**: falta o painel de filtros; **Base de eleitores**: filtros avançados (bairro, município, etiqueta) e etiquetas nos cadastros.
7. **Aniversários**: o cron envia parabéns às 11h UTC (8h BRT); a deduplicação eleitor+atendimento está em `lib/aniversarios.ts` (não revisada).
8. **Mapa (`territorio`)** é componente de cliente sem `exigir()`; o RLS já protege os dados.
9. Tema escuro é feito por CSS global (`.dark`), não por `darkMode` do Tailwind — telas novas usam as mesmas classes e herdam.
10. **LGPD**: política de privacidade/base legal antes de dados reais. Logs não guardam CPF.

## Conta administradora
Rode `supabase/promover-admin.sql` no SQL Editor para dar acesso total a `admin@admin.com` (a conta precisa existir em Authentication → Users). **Troque a senha dessa conta** (e prefira um e-mail real) antes de entrar com dados reais de eleitores.

## Lembretes de segurança
- Trocar a conta `admin@admin.com`/senha fraca e qualquer chave já exposta; restringir a chave do Google Maps por domínio.
- Desativar o cadastro público no Supabase (Authentication → Providers → Email → "Allow new users to sign up" OFF).
- Na 1ª execução do SQL, **todos os usuários existentes viram administrador**; rebaixe em Usuários & Equipe.
