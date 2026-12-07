# Resposta a incidente — DAS do MEI em dia

> Plano de resposta a incidente (baseline A26). Revisar junto com o
> `THREAT-MODEL.md` a cada mudança de escopo. Este projeto é um PWA 100%
> local: não há servidor, conta, login, pagamento nem dado de usuário em
> servidor — por isso não há incidente de vazamento de base de dados nem de
> invasão de servidor a tratar aqui. Os incidentes possíveis são outros, e
> estão listados abaixo.

## Como um incidente chega até nós

| Canal | O que chega por ele |
|---|---|
| GitHub Security Advisories (privado) — ver `SECURITY.md` | Reporte de vulnerabilidade no código, nas dependências ou no pipeline. **É o canal certo; nunca issue pública.** |
| Alertas do Dependabot (e-mail + aba Security do repo) | Vulnerabilidade conhecida em dependência, com correção disponível. |
| Alertas do code scanning (Semgrep, Trivy, CodeQL) | Achado de SAST ou de varredura de dependências no CI. |
| CI vermelho no `main` | Build, teste ou varredura de segurança falhando — pode ser o primeiro sinal de uma dependência comprometida. |
| Relato de usuário (issue pública) | Comportamento errado no app, dado sumido, tela quebrada, suspeita de golpe usando o nome do app. |

## Classificação (linguagem simples)

| Nível | O que significa | Exemplos neste projeto |
|---|---|---|
| **Crítico — agir na hora** | Usuário pode perder dinheiro ou ter o dado adulterado | Cálculo de multa/juros/vencimento errado em produção; dependência comprometida com código malicioso no bundle; deploy adulterado no GitHub Pages; golpe ativo se passando pelo app. |
| **Alto — corrigir no dia** | Risco real, mas sem perda imediata | Vulnerabilidade HIGH/CRITICAL em dependência (Dependabot/Trivy); segredo vazado no histórico do git; falha de segurança no pipeline. |
| **Moderado — corrigir na semana** | Precisa de correção, sem urgência | Vulnerabilidade medium em dependência de desenvolvimento; erro de exibição que confunde o usuário; bug que apaga dado local sem backup. |
| **Baixo — entrar no backlog** | Melhoria ou falso positivo confirmado | Alerta de ferramenta sem impacto no app; texto confuso; risco aceito já documentado no `THREAT-MODEL.md`. |

## Resposta passo a passo

### 1. Confirmar (até 1 dia útil para crítico/alto)

1. Reproduzir o problema a partir do relato ou do alerta — com os passos
   escritos, não de cabeça.
2. Classificar pelo quadro acima e registrar: o que aconteceu, quando foi
   percebido, quem é afetado e qual é o impacto.
3. Se for vulnerabilidade de segurança, **não abrir issue pública** —
   trabalhar no advisory privado do GitHub até a correção estar pronta.

### 2. Conter

| Cenário | Contenção imediata |
|---|---|
| Cálculo errado em produção | Avisar no README e, se houver canal com os usuários, orientar a conferir o valor no PGMEI; corrigir a regra em `src/lib/taxRules.ts` e republicar. |
| Dependência comprometida | Travar a versão no `package.json`/`package-lock.json` (ou remover a dependência); rodar `npm ci` limpo e republicar. |
| Deploy adulterado (Pages) | Reverter o commit suspeito no `main` e republicar pelo workflow `pages.yml`; revisar o histórico e as Actions usadas. |
| Segredo vazado no git | Revogar o segredo na origem **antes** de limpar o histórico; depois reescrever o histórico e forçar a atualização com cuidado (o Gitleaks do CI barra novos vazamentos). |
| Golpe usando o nome do app | Avisar no README e em `SECURITY.md` que o app nunca pede CPF, CNPJ, Pix ou pagamento; orientar a denúncia nos canais oficiais. |
| Bug que apaga dado local | Orientar o backup em JSON (Configurações → Exportar backup) e corrigir o fluxo que apaga sem confirmação. |

### 3. Corrigir

1. Correção no `main`, com teste que reproduz o problema (um teste
   adversário novo, quando for o caso — ver `docs/adversarial-test.md`).
2. CI verde no `main` antes de considerar resolvido: lint, testes, build,
   Gitleaks, `npm audit`, Trivy e Semgrep.
3. Se a correção for em dependência: atualizar, rodar `npm ci`, testes e
   build, e confirmar que os alertas do Dependabot fecharam.

### 4. Comunicar

- **Vulnerabilidade corrigida:** publicar o advisory do GitHub com
  crédito a quem reportou (se desejar) e registrar a correção no
  CHANGELOG quando aplicável — ver `SECURITY.md`.
- **Cálculo errado ou dado afetado:** avisar no README o que estava
  errado, por quanto tempo, e o que o usuário deve conferir (sempre
  orientar a confirmação no PGMEI, a fonte oficial).
- **Sem exagero e sem esconder:** dizer o que aconteceu, o que foi feito
  e o que falta — sem prometer o que ainda não foi verificado.

### 5. Aprender (até 7 dias depois do fechamento)

1. Escrever o que aconteceu, a causa raiz e o que mudou para não se
   repetir — como risco novo ou controle novo no `THREAT-MODEL.md`, ou
   como vetor novo no `docs/adversarial-test.md`.
2. Se a causa foi processo (ex.: dependência sem revisão, regra sem
   fonte), ajustar o processo e o checklist da baseline.
3. Revisar este plano: ele continua válido para o escopo atual do app?

## O que NÃO fazer durante um incidente

- Não apagar evidência (logs do CI, alerta, commit) antes de entender a causa.
- Não publicar correção sem teste que reproduza o problema.
- Não abrir issue pública com detalhe de vulnerabilidade antes da correção.
- Não pedir ao usuário dado que o app nunca pede (CPF, CNPJ, senha, Pix).
- Não declarar "resolvido" com o CI vermelho ou com alerta aberto.

## Contatos e referências

- Reporte privado de vulnerabilidade: [GitHub Security Advisories](https://github.com/ManoelVictorD/das-mei/security/advisories/new)
- Modelo de ameaça e riscos aceitos: `THREAT-MODEL.md`
- Política de segurança: `SECURITY.md`
- Teste adversário (vetores e correções): `docs/adversarial-test.md`
- Fonte oficial dos valores do DAS: Portal do Simples Nacional (PGMEI)
