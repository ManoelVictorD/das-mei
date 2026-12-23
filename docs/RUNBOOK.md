# Runbook: das-mei

## Serviço
PWA offline em pt-BR que mostra a situação do DAS do MEI, calendário de
vencimentos, cálculo de multa e juros por mês em atraso e risco de exclusão
do Simples Nacional, com passo a passo de regularização. Interface React
em `src/`, regras em `src/lib/taxRules.ts` e `src/lib/dasCalc.ts`, dados
locais em IndexedDB via Dexie (`src/db/db.ts`). Publicado pelo GitHub Pages
(workflow `pages.yml`) em https://manoelvictord.github.io/das-mei/ , a mesma
URL vigiada pelo `uptime.yml`; nenhum dado do MEI sai do aparelho.

## Subida
1. Na raiz de `das-mei`: `npm ci && npm test && npm run typecheck && npm run lint`
2. `npm run build` e `npm run preview` para conferir calendário, tabela de
   meses e medidor de risco com o exemplo de `src/lib/exemplo.ts`.
3. Publicação pelo `pages.yml`; release pelo `release.yml`. Mudança em
   regra tributária exige fonte oficial e teste em `taxRules` ou `dasCalc`.

## Verificação de saúde
- `uptime.yml` verde, PWA abrindo offline após primeira visita e console
  silencioso.
- Fumaça: mês em atraso conhecido calcula multa e juros esperados e o
  calendário marca o vencimento correto.
- Backup e restauração locais (`src/lib/backup.ts`) funcionam sem rede.
- Limiar do SLO (`docs/SLO.md`) para PWA do DAS do MEI: orçamento de erro mensal de 1% das
  verificações de uptime de `das-mei`.

## Sintomas e diagnóstico
- Multa ou juros divergentes: reproduzir em `src/lib/dasCalc.ts` e
  `src/lib/money.ts` com `npm test`; conferir arredondamento em centavos
  antes de mexer na tela.
- Calendário com vencimento errado: inspecionar `src/lib/taxRules.ts` e
  `src/components/CalendarView.tsx`; regra de dia útil é dado, não chute.
- Dados sumiram após atualizar o PWA: conferir migração do Dexie em
  `src/db/db.ts` e orientar restaurar do backup exportado; nunca pedir o
  arquivo de backup com dado real em issue pública.
- Risco de exclusão exagerado ou brando: revisar `RiskGauge` contra a
  regra vigente e os testes de `taxRules`.

## Mitigação
- Cálculo errado no ar pode levar o MEI a pagar errado ou ignorar risco
  real: corrigir na mesma passada ou republicar a última versão boa pelo
  `pages.yml` enquanto corrige, com aviso no `CHANGELOG.md`.
- Nunca orientar pagar guia gerada fora dos canais oficiais do governo; o
  app calcula e orienta, quem emite é o canal oficial.

## Rollback
Seguir `docs/ROLLBACK.md` de `das-mei`: redeploy do commit da última tag boa no Pages,
verificar site, console e suíte, registrar causa no `CHANGELOG.md`. O
banco local do aparelho não é apagado pelo rollback.

## Escalação e contato
Responsável por `das-mei`: Manoel Victor Duarte. Segurança: relato privado conforme
`SECURITY.md`, nunca issue pública com detalhe explorável nem dado do MEI.
Uso: issue com template e exemplo fictício.

## Pós-incidente
Causa, impacto, correção e trava nova na mesma passada em `das-mei`; incidente de regra
tributária registra a fonte oficial consultada e o teste que trava o caso.
