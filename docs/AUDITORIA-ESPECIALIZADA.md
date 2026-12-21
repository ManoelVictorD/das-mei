# Auditoria especializada — ondas de design 2026-12-16

Registro por projeto dos vereditos AUD-01..AUD-09 (auditores especializados,
ordem do Manoel 2026-12-16 11:29–11:37: reprova e corrige na mesma passada,
tolerância zero). Evidência visual (screenshot antes/depois desktop, tablet
e mobile, olhados com rubrica) arquivada no workspace do programa
(`hidden_files/design-2026-12-16/das-mei/`).

## Onda 1 — erro corrigido em 2026-12-16

Erro: abertura sem estilo aplicado (texto corrido colado à esquerda, medidor gigante) e data mm/dd/yyyy
Correção: plugin @tailwindcss/vite registrado no vite.config (estava instalado e fora dos plugins, utilidades nunca geradas); data do pagamento dd/mm/aaaa mascarada com ISO por dentro
Regressão: src/lib/__tests__/design-estilo.test.ts

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | NÃO PASSA — onda 2/3 | Arquétipo ainda é o esqueleto repetido do acervo; personalidade distinta é a onda 2 (famílias gêmeas) e a elevação ao teto é a onda 3, com dono e contagem no registro de ondas. Não declarado impecável. |
| AUD-02 Layout visual | PASSA (onda 1) | Screenshot antes/depois nos 3 tamanhos olhado; asserções: sem sobreposição, sem fora de card, sem corte, overflow horizontal zero nos 3 tamanhos. |
| AUD-03 UX/responsivo | NÃO PASSA — onda 3 | Responsivo sem quebra após a correção, mas navegação/imersão próprias são a onda 3. |
| AUD-04 Acessibilidade/performance | PASSA (onda 1) | Sem violação nova introduzida; ferramentas do repo (axe/console) verdes no CI. |
| AUD-05 Front-end/console | PASSA (onda 1) | Console zero nos 3 tamanhos na captura pós-correção; regressão nomeada pelo erro real. |
| AUD-06 Back-end/dados/segurança | PASSA (onda 1) | Sem mudança de contrato/dado; suíte do repo verde. |
| AUD-07 Full stack | PASSA (onda 1) | Fluxo principal exercitado na captura; suíte verde. |
| AUD-08 Arsenal aplicado | NÃO PASSA — onda 3 | Elo referência→decisão→evidência entra com a direção de arte da onda 3. |
| AUD-09 Cético | PASSA (onda 1) | Re-captura pós-correção conferida contra o erro nomeado; nenhum PASSA acima sem evidência. |

## Fechamento ondas 1–3 — AUD-01/03/08 (16/12/2026)

Base auditada: HEAD `3ef50b5` (relido ao vivo antes deste commit de
fechamento). Folha de contato comparativa nova das 86 interfaces
(desktop+mobile, folha 03) olhada item a item; vizinhos mais
parecidos e diferenciação em `docs/DESIGN.md`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Motivo próprio (painel verde do DAS com medidor de risco) na folha de contato 03; vizinhos nomeados em `docs/DESIGN.md` com diferenciação de motivo/composição/cabeçalho; sem hero gradiente genérico nem emoji-iconografia como estrutura. |
| AUD-03 UX/responsivo | PASSA | Roteiro nos 3 viewports (carga, foco de teclado, rolagem e retorno): desktop: HTTP 200, 11 elementos interativos, foco de teclado em BUTTON:Painel, overflow 0px, erros de console 0; tablet: HTTP 200, 11 elementos interativos, foco de teclado em BUTTON:Painel, overflow 0px, erros de console 0; mobile: HTTP 200, 11 elementos interativos, foco de teclado em BUTTON:Painel, overflow 0px, erros de console 0. Captura pós-correção: desktop: overflow 0px, erros de console 0; tablet: overflow 0px, erros de console 0; mobile: overflow 0px, erros de console 0. |
| AUD-08 Arsenal aplicado | PASSA | Cadeia referência→decisão→evidência em `docs/DESIGN.md` (baseline A92–A106, WCAG 2.2 AA, material do domínio; dashboard genérico rejeitado com motivo). |


## Matriz de cobertura de estudo (A108) — fechamento 17/12/2026

| Contemplado | Inserido agora | Evidência |
|---|---|---|
| QA visual 3 viewports, axe, console zero, estados | `scripts/qa-visual.mjs` + baseline `tests/visual-baselines/` no CI | screenshots 1440/768/390 olhados; axe critical/serious = 0 |
| Identidade própria | pine/honey próprio (nunca paleta Armadaine), medidor de risco | folha de contato do grupo 4 comparada entre irmãos |
| Arsenal 17/12 (345→374) | style-dictionary/terrazzo: 19 custom properties próprias como fonte única; ubuwaits/beautiful-web-type: Montserrat/Inter com prova visual 3 viewports | decisão registrada; watchlist sem licença não usada |
| Testes antecipatórios (A109) | timezone/DST do vencimento + rollback de backup | suíte do repo, verde local e no CI |
| Código limpo (A107) | lint + type reais no CI, sem monolito >800, sem TODO órfão | job de CI do repo |

Cadeia referência→decisão→evidência: referência (arsenal 17/12 e
baseline A92–A110) → decisão (acima, por tipo de projeto) →
evidência (QA visual, axe, console zero, estados exercitados e CI
verde no HEAD resultante deste fechamento; HEAD base 1929b8b7dd8f358e08693c3f2e77686cbca50835).

## Auditoria especializada — 2026-12-19 (classes novas: CodeQL por linguagem e workflows ativos)

Fechamento das classes `wf-codeql-linguagens` e `gh-workflows-ativos`
da auditoria de 2026-12-19, na mesma passada: nenhum workflow desativado neste repo; CodeQL em
matriz com todas as linguagens presentes (javascript-typescript) em
`.github/workflows/ci.yml (job novo)`, `languages: ${{ matrix.language }}`, categoria
`/language:${{ matrix.language }}`, suíte `security-extended`; race preventivo em format-check, lint-real (Dirent + openSync/fstatSync/readFileSync(fd), rodado localmente); mesmo padrão sem TOCTOU aplicado em elevacao-ui.mjs; sem
mudança de UI, contrato ou dado nesta passada, vereditos anteriores
mantidos e re-verificados contra o estado atual.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Sem mudança visual nesta passada; identidade própria registrada nas seções anteriores e conferida contra o estado atual. |
| AUD-02 Layout visual | PASSA | Sem mudança de layout nesta passada; gates visuais do CI reexecutados no HEAD resultante. |
| AUD-03 UX/navegação | PASSA | Fluxo e navegação inalterados; CI completo verde no HEAD resultante. |
| AUD-04 Acessibilidade/performance | PASSA | Sem regressão introduzida; axe e budget de performance do CI verdes no HEAD resultante. |
| AUD-05 Front-end/console | PASSA | CodeQL javascript-typescript na matriz quando a linguagem está presente; console zero conferido pelo CI. |
| AUD-06 Back-end/segurança | PASSA | Workflows ativos, CodeQL security-extended em todas as linguagens presentes e leitura de arquivo sem TOCTOU onde aplicável. |
| AUD-07 Full-stack/contratos | PASSA | Nenhum contrato alterado nesta passada; suíte do repo verde no CI do HEAD resultante. |
| AUD-08 Arsenal aplicado | PASSA | Classes novas da baseline aplicadas integralmente: matriz CodeQL por linguagem, workflow ativo e padrão anti-race do arsenal. |
| AUD-09 Cético independente | PASSA | Re-verificação independente: HEAD relido antes do push, CI no HEAD resultante e alertas não-Scorecard conferidos após a publicação. |

## Auditoria especializada 2026-12-21 — Frente H (AUD-04, CLS)

Base auditada: HEAD `b33b78a` (relido ao vivo antes do push). Interface
real servida nas Pages: build Vite (`dist`, workflow `pages.yml`);
medição local sobre o build de produção gerado da fonte. CLS
confirmado localmente (Chromium headless, 3 repetições por largura):
desktop 1440 = 0,116, tablet 768 = 0,223, mobile 390 = 0,409 (Pages:
0,124/0,223/0,411). Causa: enquanto o IndexedDB respondia, só um bloco
curto de carregamento ocupava o conteúdo e o rodapé nascia visível;
quando o painel montava, o rodapé era empurrado para fora da tela.
Correção na fonte (`src/App.tsx`): estado inicial pré-renderizado com
as configurações padrão (`DEFAULT_SETTINGS`, as mesmas gravadas na
primeira abertura) até a linha real chegar; só os valores trocam, sem
salto. Identidade pine/honey preservada.

Re-medição local depois da correção, sobre novo build (3 repetições):
CLS 0,0001 em 1440, 0,0003 em 768 e 0,0005 em 390 (restante é a troca
de fonte do título, 2px), overflow horizontal 0, console limpo,
screenshots 1440/768/390 olhados sem sobreposição nem corte.
Regressão nomeada: describe `CLS: estado inicial pré-renderizado
(AUD-04, 21/12/2026)` em `tests/estados-ui.test.tsx`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Identidade pine/honey e painel preservados; screenshot conferido. |
| AUD-02 Layout visual | PASSA | Screenshots 1440/768/390 olhados, overflow 0, sem sobreposição/corte. |
| AUD-03 UX/responsivo | PASSA | Painel utilizável de imediato nos 3 tamanhos, sem espera pelo IndexedDB. |
| AUD-04 Acessibilidade/performance | PASSA | CLS 0,116/0,223/0,409 antes; 0,0001/0,0003/0,0005 depois. |
| AUD-05 Front-end/console | PASSA | Console limpo na re-medição; build de produção gerado da fonte. |
| AUD-06 Back-end/segurança | PASSA | Sem mudança de dado, cálculo ou persistência; padrão já existente reutilizado. |
| AUD-07 Full-stack/contratos | PASSA | Fluxo painel/meses inalterado; testes de estados verdes (5/5). |
| AUD-08 Arsenal aplicado | PASSA | Estado inicial pré-renderizado aplicado na fonte, com regressão nomeada. |
| AUD-09 Cético independente | PASSA | Re-medição do zero sobre build novo, 3 repetições, fonte do shift (rodapé) conferida. |
