# DAS do MEI em dia

> **O MEI não sabe se o DAS está em dia, quando vence, nem o que acontece se atrasar — e a exclusão do Simples Nacional é o medo constante.**

O **DAS do MEI em dia** é um PWA offline, em pt-BR, que mostra a situação do DAS, o calendário de vencimentos e o risco de exclusão do Simples Nacional — com o cálculo de multa e juros de cada mês em atraso e um passo a passo para regularizar.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual-baselines/desktop.png)

## A dor (validada — 6 perguntas)

1. **Quem sente:** o microempreendedor individual (MEI) — são **11 milhões+ de MEIs ativos** no Brasil; **3,62 milhões** com dívida ativa.
2. **Qual dor:** "Não sei se meu DAS está em dia, quando vence, nem o que acontece se atrasar."
3. **O que ele usa hoje:** o Portal do Simples Nacional (confuso) ou o contador.
4. **Quanto vale resolver:** o atraso gera **multa de 0,33% ao dia (até 20%) + juros**, e pode **excluir o MEI do Simples Nacional** — o que inviabiliza o negócio.
5. **Como ele descobre:** busca, GitHub e redes do autor.
6. **Menor entregável que prova o valor:** este PWA — situação + vencimentos + alerta de risco, offline.

## O que o app faz

- **Situação do DAS:** registre cada competência (mês, valor, pago/em aberto) ou importe por CSV. O app calcula, por mês em atraso, a **multa (0,33% ao dia, teto de 20%)** e os **juros** — tudo em centavos inteiros, sem erro de arredondamento.
- **Calendário de vencimentos:** o ano inteiro, com o próximo vencimento em destaque. O DAS vence **todo dia 20** do mês seguinte à competência (se cair no fim de semana, vai para a segunda-feira).
- **Alerta de risco de exclusão:** um medidor de 0 a 100 (tempo de atraso, valor em aberto e faturamento anual vs. o limite do MEI) com os motivos explicados.
- **Checklist para regularizar:** o passo a passo (emitir a guia no PGMEI, pagar ou parcelar, DASN, débito automático), com o progresso salvo.
- **Histórico local:** tudo o que você fez no app, só no seu aparelho.
- **Offline de verdade:** PWA instalável; funciona sem internet depois do primeiro carregamento.

## Honestidade: o que o app NÃO faz

> **Este app NÃO consulta o Portal do Simples Nacional** — a consulta oficial exige login gov.br, e nenhum app de terceiros pode fazê-la por você. Ele trabalha com **os dados que você informa** + as **regras e o calendário oficiais**. O valor está no acompanhamento, no cálculo e no alerta — não na consulta ao governo.
>
> Os valores de multa e juros são **estimativas**: a multa segue a regra oficial (0,33% ao dia, teto de 20%), mas os juros oficiais usam a **Selic acumulada** — o valor exato só sai na guia oficial do PGMEI. **Pague sempre pela guia oficial** no Portal do Simples Nacional — nunca por boleto ou Pix recebido por mensagem.
>
> Feriados não são considerados no calendário (variam por cidade). Se o dia 20 cair num feriado, o vencimento oficial vai para o próximo dia útil.

## Valores e regras (versionados, editáveis)

Os valores vivem em `src/lib/taxRules.ts` (versão **2026.1**, verificada em 2026-12-07) e são **editáveis em Configurações** — se a Receita mudar um valor, você corrige no app sem esperar uma nova versão.

| Atividade | DAS mensal 2026 |
|---|---|
| Comércio ou indústria | R$ 82,05 |
| Prestação de serviços | R$ 86,05 |
| Comércio e serviços | R$ 87,05 |
| MEI Caminhoneiro | R$ 195,52 (municipal; varia por carga e destino) |

- Salário mínimo 2026: **R$ 1.621,00** (Decreto 12.797/2025); INSS do MEI = 5% do mínimo (R$ 81,05) + R$ 1,00 de ICMS e/ou R$ 5,00 de ISS.
- Limite de faturamento do MEI em 2026: **R$ 81.000/ano** (tolerância até R$ 97.200, com recolhimento da diferença). A LC 238/2026 eleva para R$ 110.000 em 2027 e R$ 140.000 a partir de 2028.
- DASN (declaração anual): até **31 de maio**.
- Fontes: Receita Federal, Lei Complementar 123/2006, Lei 9.430/1996 art. 61 — valores confirmados em Nubank, Serasa, Mercado Pago e Nith em 2026-12-07.

## Stack

React 19 + Vite 6 + TypeScript + Tailwind CSS 4 + Dexie (IndexedDB) + vite-plugin-pwa · Vitest · GitHub Pages · GitHub Actions (CI com Gitleaks, auditoria de dependências, Trivy, Semgrep + SARIF, dependency review, OSSF Scorecard).

## Como rodar

```bash
npm ci
npm run dev        # desenvolvimento
npm test           # testes (Vitest)
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run build      # build de produção (dist/)
```

Requer Node.js 20+.

## Como usar

1. Abra o app e, em **Configurações**, escolha a sua atividade (e informe o faturamento anual, se quiser o alerta de desenquadramento).
2. Em **Meus DAS**, registre cada mês (competência, valor, pago ou não) — ou importe um CSV (`AAAA-MM;valor;pago;data do pagamento`).
3. O **Painel** mostra o próximo vencimento, o total em aberto e o medidor de risco. O **Calendário** mostra o ano inteiro. Em **Regularizar**, o passo a passo para sair do atraso.

Os dados ficam **só no seu aparelho** (IndexedDB). Não há conta, login, servidor, analytics nem rastreador. Exporte o backup em JSON em Configurações antes de trocar de aparelho ou limpar o navegador — e importe o mesmo arquivo no aparelho novo (com prévia do que será substituído antes de confirmar). Importação por CSV detecta competência duplicada no arquivo e conflito com mês já registrado (inclusive pago), exigindo escolha antes de gravar.

## Segurança

- 100% local: nenhum dado é enviado para servidor nenhum (ver `THREAT-MODEL.md`).
- Sem segredos no código; CI com Gitleaks (histórico completo), `npm audit`, Trivy, Semgrep e dependency review — todos bloqueantes.
- CSP via `<meta>` (o GitHub Pages não permite cabeçalhos); nenhuma dependência externa em runtime (fontes auto-hospedadas).
- Validação de entrada com Zod em todo formulário e na importação de CSV; cálculos em centavos inteiros com testes.
- Teste adversário com 21 vetores (entradas hostis, CSV malicioso, XSS na exibição) em `tests/adversarial.test.tsx`, documentado em `docs/adversarial-test.md`.
- Service worker só cacheia o shell e os assets públicos (baseline A29): nenhum dado do usuário entra no Cache Storage.
- Veja `SECURITY.md` para reportar uma vulnerabilidade e `THREAT-MODEL.md` para o modelo de ameaça completo.
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/stuff/about/xpp4xmjni6b226nfkmymdw9lf/contact.php — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.

## Licença

MIT — veja `LICENSE`.

## Roadmap

- [ ] Lembrete do próximo vencimento (notificação local do PWA)
- [ ] Exportar o resumo mensal em PDF
- [ ] Comparar o valor estimado com o valor oficial informado pelo usuário (calibragem da Selic)
- [ ] DASN: lembrete e checklist próprios (31 de maio)
- [ ] Modo "contador": exportar o resumo para enviar ao contador


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).
