# Teste adversário — das-mei (A21)

> Executado em 2026-12-07, como suíte automatizada em
> `tests/adversarial.test.tsx` (21 vetores) + verificação do código-fonte.
> Nenhum vetor burlado sem correção: os 4 problemas encontrados foram
> corrigidos na mesma passada e a suíte hoje passa inteira.
>
> Como reproduzir: `npm test` (a suíte adversária roda junto com as demais)
> ou `npx vitest run tests/adversarial.test.tsx`.
>
> Resultado: **66 testes no total (45 existentes + 21 adversários), todos
> passando**, em 2026-12-11. Typecheck (`tsc --noEmit`) e lint (ESLint)
> também limpos.

## Por que estes vetores

O app é 100% local: não há servidor, conta, login, CNPJ/CPF coletado nem
dado enviado para terceiros. Não existe SSRF, SQL injection nem
autenticação para atacar — então os vetores miram o que existe de verdade
neste projeto: **validação de entrada** (formulário, CSV, configurações),
**cálculo em centavos**, **importação de CSV** e **renderização no
navegador** (XSS). Cada vetor tem o resultado esperado (bloqueado ou
tratado sem crash).

## Vetores tentados e resultado

| # | Vetor | Alvo | Resultado |
|---|---|---|---|
| 1 | Competência fora do formato (`2026-13`, `nov/2026`, `2026-1`, vazio, `2026-11-01`) | `competenciaSchema` (Zod) | ✅ BLOQUEADO — rejeitado com erro tratado. `2026-11 ` (com espaço) é aceito porque o schema faz trim — comportamento esperado, não brecha. |
| 2 | Competência gigante (100 mil caracteres), com byte nulo, unicode e quebra de linha | `competenciaSchema` | ✅ BLOQUEADO — rejeitado em menos de 2 s, sem crash. |
| 3 | Ano fora da faixa 2020–2100 (`2019-12`, `2101-01`) | `competenciaSchema` | ✅ BLOQUEADO — rejeitado; os limites 2020 e 2100 passam. |
| 4 | Valor negativo, gigante (`10_000_000`, `1e21`), fracionado (`86.05`), `NaN`, `Infinity`, string `"8605"` | `mesDasInputSchema` | ✅ BLOQUEADO — tudo rejeitado; só centavos inteiros dentro da faixa passam. |
| 5 | Configurações fora da faixa (multa 50%/dia, teto 200%, juros negativo, faturamento `1e21`, atividade `ltda`, injeção de texto na atividade) | `settingsInputSchema` | ✅ BLOQUEADO — tudo rejeitado. |
| 6 | Chave `__proto__` em `dasOverrideCents` (prototype pollution) | `settingsInputSchema` | ✅ BLOQUEADO — o Zod descarta a chave; `({}).polluted` continua `undefined`. |
| 7 | Texto hostil no campo de valor (`<script>alert(1)</script>`, `86,05; DROP TABLE meses`, `0x10`, `1e5`, `NaN`, `Infinity`) | `parseBRLToCents` | ✅ BLOQUEADO — tudo vira `null` (valor inválido). |
| 8 | Valor com dígitos demais (`999999999999999999999`, `10000000,00`) | `parseBRLToCents` | ⚠️ ENCONTRADO E CORRIGIDO — antes virava `1e+23` centavos, fora da faixa segura de inteiro do JavaScript. Agora retorna `null`; o teto aceito é R$ 9.999.999,99 (correção 1). |
| 9 | `formatBRL(NaN)`, `formatBRL(Infinity)`, `formatBRL(82.05)` | `formatBRL` | ✅ BLOQUEADO — lança `TypeError`; nunca formata lixo. |
| 10 | Dias de atraso `NaN` ou `Infinity` | `calcularEncargos` | ⚠️ ENCONTRADO E CORRIGIDO — antes devolvia multa/juros/total `NaN`, e `formatBRL(NaN)` quebra a tela. Agora lança `TypeError` (correção 2). |
| 11 | Dias negativos (`-5`) e dias absurdos (1 bilhão) | `calcularEncargos` | ✅ TRATADO — negativos viram 0; com 1 bilhão de dias a multa trava no teto de 20% (R$ 16,41) e o total continua finito e inteiro. |
| 12 | `resumirMes` com competência inválida (`2026-13`, `lixo`, vazio) | `resumirMes` | ✅ TRATADO — devolve `null`, sem crash. |
| 13 | Data impossível ou malformada (`2026-02-30`, `2026-13-01`, `07/12/2026`, com hora) | `parseDataIso` | ✅ BLOQUEADO — devolve `null`; só `AAAA-MM-DD` com dia real passa. |
| 14 | Formatação de competência inválida (`<script>…</script>`, `2026-13`) | `formatCompetencia*` | ✅ TRATADO — devolve o texto como está, sem quebrar. |
| 15 | Injeção e texto hostil nas linhas do CSV (script no valor, `DROP TABLE` na data, data impossível) | `parseCsvImport` | ✅ BLOQUEADO — as 3 linhas viram erro listado; a linha válida importa normalmente. |
| 16 | Valor em hexadecimal (`0x10`), notação científica (`1e5`), 3 casas decimais (`86,055`), valor vazio | `parseCsvImport` | ⚠️ ENCONTRADO E CORRIGIDO — o CSV usava `Number()` direto: `0x10` valia R$ 16,00 e `1e5` valia R$ 100.000,00, formatos que o formulário rejeita. Agora o CSV usa o mesmo parser do formulário (correção 3). |
| 17 | CSV com 10.000 linhas | `parseCsvImport` | ✅ TRATADO — processado em menos de 5 s, sem travar. |
| 18 | Linha de 100 mil caracteres no CSV | `parseCsvImport` | ✅ TRATADO — vira erro listado em menos de 2 s; a linha válida ao lado importa. |
| 19 | Cabeçalho falso no meio do CSV e linha sem campos | `parseCsvImport` | ✅ TRATADO — viram erro listado; as linhas válidas importam. |
| 20 | Payload de XSS na competência (`<img src=x onerror=alert(1)>`) renderizado na tabela | `MonthsTable` (React) | ✅ BLOQUEADO — nenhum `<img>` ou `<script>` é criado; o payload aparece como texto. O React escapa o conteúdo por padrão. |
| 21 | Varredura do código-fonte por `dangerouslySetInnerHTML`, `innerHTML` e `eval(` | todo `src/` | ✅ BLOQUEADO — nenhuma ocorrência. Não há rota de escape da proteção do React. |
| 22 | Agrupamento de milhar malformado (`1.2.3,45`, `1.2345,67`) | `parseBRLToCents` | ⚠️ ENCONTRADO E CORRIGIDO — antes virava R$ 123,45 (os pontos eram apagados sem checar o tamanho dos grupos). Agora retorna `null`; só grupos de exatamente 3 dígitos passam (correção 5, auditoria 11/12 pass 3). |

## Correções aplicadas durante o teste (todas antes do push)

1. **Valor gigante fora da faixa segura** (`src/lib/money.ts` —
   `parseBRLToCents`): um texto com 21 dígitos virava `1e+23` centavos —
   número fora da faixa segura de inteiro do JavaScript — e só seria
   barrado depois, no schema. Corrigido: a função agora rejeita
   (`null`) qualquer valor acima de R$ 9.999.999,99 (o maior valor que
   qualquer campo do app aceita) ou fora da faixa segura de inteiro.
2. **Dias de atraso `NaN`/`Infinity` contaminavam o cálculo**
   (`src/lib/dasCalc.ts` — `calcularEncargos`): `NaN` virava
   multa/juros/total `NaN`, e `formatBRL(NaN)` lança `TypeError` — ou seja,
   quebraria a tela se um dia chegasse lá. Corrigido: a função agora lança
   `TypeError` quando `dias` não é finito (mesmo padrão da validação de
   `dasCents` que já existia).
3. **CSV aceitava formatos que o formulário rejeita** (`src/lib/schemas.ts`
   — `parseCsvImport`): o valor do CSV era convertido com `Number()`
   direto, então `0x10` valia R$ 16,00, `1e5` valia R$ 100.000,00 e
   `86,055` era arredondado silenciosamente. Corrigido: o CSV agora usa
   `parseBRLToCents`, o mesmo parser do formulário — uma única regra de
   valor no app inteiro.
4. **Data validada com `Date.parse` leniente** (`src/lib/schemas.ts` —
   `dataIsoSchema`): o `Date.parse` aceitava `"2026-11-18'"` (lixo após a
   data) e rolava `"2026-02-30"` para 02 de março. Descoberto pelo vetor
   15: uma injeção com `;` no meio era fatiada pelo separador do CSV e a
   data suja passava. Corrigido: a validação agora usa `parseDataIso`
   (regex `AAAA-MM-DD` + checagem de dia real), a mesma função usada no
   resto do app.
5. **Agrupamento de milhar malformado aceito** (`src/lib/money.ts` —
   `parseBRLToCents`, auditoria 11/12 pass 3, vetor 22): com vírgula e
   ponto juntos, a função apagava todos os pontos sem checar o tamanho
   dos grupos — `"1.2.3,45"` virava R$ 123,45. Corrigido: quando há ponto
   e vírgula, o texto tem que casar `^\d{1,3}(\.\d{3})+,\d{1,2}$`
   (grupos de exatamente 3 dígitos), a mesma regra do dosimetria-lgpd e
   do exclusao-simples; fora disso, retorna `null`. Regressão em
   `src/lib/__tests__/money.test.ts`.

## O que o teste NÃO cobre (limites conhecidos)

- **Limite de 200 KB do arquivo CSV** vive na página `MeusDas.tsx`
  (interface), não em `parseCsvImport` — o vetor 17 prova que o parser
  aguenta 10.000 linhas, mas o teto de tamanho do arquivo é aplicado na
  tela antes de chamar o parser.
- **Dados já gravados no IndexedDB**: se uma extensão maliciosa ou outro
  código com acesso ao navegador gravar dado sujo direto no banco local,
  o app confia no que lê (o vetor 20 prova que, mesmo assim, nada é
  executado na tela — o React escapa). Proteger o navegador do usuário
  está fora do alcance do app (ver ../THREAT-MODEL.md).
- **Cálculo de juros**: os juros são uma aproximação (1% ao mês), não a
  Selic acumulada — limitação documentada, não falha de segurança (ver
  ../THREAT-MODEL.md, risco aceito 2).

## Como reproduzir

```bash
npm test   # inclui tests/adversarial.test.tsx (21 vetores)
```
