# Arquitetura — DAS do MEI em dia

> Método em 4 passos (system-design-primer): contexto, containers,
> componentes, decisões/ADRs.

## 1. Contexto

| | |
|---|---|
| **Quem** | O microempreendedor individual (MEI) que não sabe se o DAS está em dia |
| **Dor** | Não sabe se o DAS está em dia, quando vence, nem o que acontece se atrasar; a exclusão do Simples Nacional é o medo constante |
| **O quê** | PWA offline que mostra a situação do DAS, o calendário de vencimentos, o cálculo de multa/juros e o risco de exclusão |
| **Restrições** | Custo zero; sem conta; sem servidor; offline-first; pt-BR; dados só no aparelho; honestidade sobre não consultar o portal do governo |

O sistema tem um único ator (o MEI) e nenhum sistema externo em runtime,
exceto o link para o Portal do Simples Nacional (aberto no navegador, sem
API) e o GitHub Pages (hospedagem estática).

## 2. Containers

```
MEI (navegador / PWA instalado)
  └─ DAS do MEI em dia (SPA React + Vite, servida pelo GitHub Pages)
       ├─ Camada de cálculo (pura, sem UI): vencimento, multa, juros, risco
       ├─ Camada de dados: Dexie (IndexedDB) — meses, configurações, histórico
       └─ Service worker (vite-plugin-pwa): cache do app shell + assets públicos
Nenhum servidor. Nenhuma rede necessária após o primeiro carregamento.
```

- **Hospedagem:** GitHub Pages (estático, grátis). O deploy é feito por
  GitHub Actions (`.github/workflows/pages.yml`).
- **CI:** GitHub Actions (`.github/workflows/ci.yml`): lint + typecheck +
  testes + build + Gitleaks (histórico completo) + npm audit + Trivy +
  Semgrep (SARIF) + SBOM. Actions fixadas por SHA.
- **Dados:** IndexedDB via Dexie, 3 tabelas (`months`, `settings`, `history`).
  Sem migração de esquema na v1 (version 1).

## 3. Componentes

```
src/
├─ lib/
│  ├─ money.ts        # centavos inteiros, formatação BRL, parse de "86,05"
│  ├─ taxRules.ts     # regras como DADOS versionados: DAS 2025/2026, multa,
│  │                   #   juros, limites de faturamento, fontes e datas
│  ├─ dasCalc.ts      # funções puras: vencimento (dia 20 + fim de semana),
│  │                   #   multa 0,33%/dia (teto 20%), juros, risco 0–100,
│  │                   #   próximo vencimento, calendário do ano
│  ├─ schemas.ts      # Zod v4: competência, mês, CSV, configurações
│  └─ format.ts       # datas pt-BR em UTC (sem depender do fuso)
├─ db/
│  └─ db.ts           # Dexie: tabelas, seed de exemplo, exportar/apagar
├─ components/
│  ├─ ui.tsx          # Card, Button, Field, Stat, Badge, HonestNote
│  ├─ RiskGauge.tsx   # medidor de risco em SVG (semicírculo animado)
│  ├─ CalendarView.tsx# calendário interativo de 12 meses + detalhe
│  ├─ MonthForm.tsx   # registrar um mês (validação Zod)
│  ├─ MonthsTable.tsx # lista de meses com encargos e ações
│  └─ Checklist.tsx   # passo a passo de regularização (persistido)
├─ pages/ (Painel, MeusDas, Calendario, Regularizar, Historico, Configuracoes)
└─ App.tsx (abas) + main.tsx + index.css (tokens esmeralda/âmbar/verde-claro)
```

Fluxo de dados: formulário → validação (Zod) → cálculo em centavos
(funções puras) → persistência Dexie → `useLiveQuery` re-renderiza.

## 4. Decisões (ADRs)

### ADR-1 — PWA 100% local, sem back-end

**Decisão:** nada de servidor, conta ou sincronização. Tudo no IndexedDB.
**Por quê:** a dor é acompanhamento e alerta, não consulta ao governo (que
exige gov.br e nenhum app de terceiros pode fazer). Local = custo zero,
privacidade total e offline de verdade.
**Consequência:** sem backup em nuvem; a mitigação é a exportação em JSON.

### ADR-2 — Regras tributárias como dados versionados

**Decisão:** valores e parâmetros vivem em `taxRules.ts` com versão, fonte e
data — e são editáveis no app.
**Por quê:** o DAS muda todo ano (salário mínimo) e o limite do MEI muda por
lei (LC 238/2026). Número fixo no código apodrece em 12 meses.
**Consequência:** quando a Receita mudar um valor, muda-se um arquivo (e a
versão) — o cálculo não muda.

### ADR-3 — Juros como aproximação documentada (1% ao mês)

**Decisão:** os juros usam 1% ao mês pro-rata, marcados como estimativa em
tela, no README e no THREAT-MODEL.
**Por quê:** o juro oficial usa a Selic acumulada diária, que um app offline
sem chave não tem. Inventar precisão seria desonesto.
**Consequência:** o valor exato só sai no PGMEI; o app serve para planejar e
alertar, não para pagar.

### ADR-4 — Dinheiro em centavos inteiros

**Decisão:** todo valor monetário circula como centavos inteiros; só vira
texto na borda.
**Por quê:** float em reais gera erro de arredondamento — inaceitável num app
que diz quanto o MEI deve.

### ADR-5 — Vencimento com deslocamento só de fim de semana

**Decisão:** dia 20 → segunda-feira se cair no fim de semana; feriados não
são considerados.
**Por quê:** feriados variam por município e não há base pública confiável e
gratuita embutida sem aumentar o app.
**Consequência:** limitação documentada em tela, no README e no THREAT-MODEL;
o usuário confirma a data exata no portal.

### ADR-6 — Sem CNPJ, CPF, nome ou e-mail

**Decisão:** o app não pede nenhum dado de identificação.
**Por quê:** minimização (LGPD) — o cálculo só precisa da atividade, das
competências e (opcional) do faturamento anual.
**Consequência:** o histórico e o backup não identificam ninguém.
