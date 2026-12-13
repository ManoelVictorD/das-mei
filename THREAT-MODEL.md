# Modelo de ameaça — DAS do MEI em dia

> Método: ativos → atacantes → controles. Revisar a cada mudança de escopo.
> Categoria do projeto (baseline v2.3): **site estático / PWA offline sem
> dados de usuário em servidor** (seção 3) + seção 1 integral. Não há
> back-end, conta, login ou dado em servidor — a seção 2 NÃO se aplica
> (B1–B29: N/A com motivo, ver abaixo).

## Ativos (o que precisa de proteção)

| Ativo | Valor | Onde vive |
|---|---|---|
| Dados do MEI (meses de DAS, faturamento anual, checklist, histórico) | Alto — é a vida financeira do negócio dele | IndexedDB do navegador, só no aparelho |
| Integridade do cálculo (multa, juros, vencimento, risco) | Alto — um cálculo errado faz o MEI pagar errado ou subestimar o risco | `src/lib/dasCalc.ts` + `src/lib/taxRules.ts` (funções puras, testadas) |
| Código e pipeline (repo, CI, Pages) | Médio — adulteração no deploy atinge todos os usuários | GitHub (repo, Actions, Pages) |
| Disponibilidade offline | Médio — o app precisa funcionar sem internet | Service worker + cache do app shell |

## O que NÃO existe aqui (e por quê isso é um controle)

Não há servidor, conta, login, senha, pagamento, nem dado enviado para
terceiros. Não há segredo no código, no log ou no histórico. O app NÃO pede
CNPJ, CPF, nome ou e-mail (minimização LGPD). Essa ausência é deliberada: a
maior parte das superfícies de ataque de um SaaS comum simplesmente não
existe neste projeto.

## Atacantes e cenários

| Atacante / cenário | Como atacaria | Probabilidade | Impacto |
|---|---|---|---|
| Extensão maliciosa ou XSS no navegador do usuário | Ler/alterar dados do IndexedDB | Baixa (exige comprometer o navegador) | Alto |
| Dependência comprometida (supply chain) | Código malicioso num pacote npm | Baixa–média | Alto |
| Erro de cálculo (não é ataque, é o maior risco real) | Multa/juros/vencimento errado; valor oficial desatualizado | Média (é onde projetos assim falham) | Alto (paga errado, subestima o risco) |
| Adulteração do deploy (Pages/Actions) | Commit malicioso ou Action comprometida | Baixa | Alto |
| Perda de dados pelo usuário | Limpar dados do navegador sem backup | Alta | Médio |
| Importação de CSV malicioso | Linha malformada, valor absurdo, texto gigante | Média | Baixo–médio (validado por Zod; nada é executado) |
| iOS/Safari: limite de armazenamento | IndexedDB apagado pelo sistema sob pressão de espaço | Baixa–média | Médio |
| Golpe de boleto/Pix falso (fora do app, mas no contexto) | Mensagem se passando pela Receita cobrando o DAS | Alta (golpe comum) | Alto (prejuízo financeiro) |

## Controles

| Camada | Controle |
|---|---|
| Cálculo | Centavos inteiros (nunca float para R$); regras como dados versionados (`taxRules.ts` v2026.1, com fonte e data); 40+ testes automatizados, incluindo os valores oficiais de 2026 verificados e o teto de 20% da multa |
| Entrada | Validação Zod em todo formulário e na importação de CSV (competência AAAA-MM, valores em faixa, texto com limite); `inputMode` adequado; sem `eval`, sem `dangerouslySetInnerHTML`; arquivo CSV limitado a 200 KB |
| Navegador | CSP via `<meta>` (`default-src 'self'`; `connect-src 'self'`; sem script/fonte/imagem de terceiros em runtime); frame-buster em `src/main.tsx` (`frame-ancestors` só vale por header — via `<meta>` o navegador ignora e avisa no console, A39); fontes auto-hospedadas |
| Dependências | Lockfile versionado; Dependabot (npm + Actions); `npm audit --audit-level=high` no CI; Trivy fs (HIGH/CRITICAL) no CI; SBOM gerado no CI |
| Segredos | Nenhum segredo existe no projeto; Gitleaks com varredura de histórico completo no CI (bloqueante); secret scanning + push protection habilitados no repo |
| Pipeline | CI com checkout de profundidade total (para o Gitleaks); Actions fixadas por SHA; permissões mínimas (`contents: read` por padrão); deploy do Pages só via workflow; dependency review em PRs; OSSF Scorecard |
| Privacidade | Sem analytics, sem rastreador; sem CNPJ/CPF/e-mail coletado; link para o Portal do Simples Nacional só abre o site oficial — nada é enviado sem o usuário tocar |
| Dados | Backup/exportação em JSON (implementado na v1); aviso no README + SECURITY.md sobre limpar os dados do navegador |
| PWA (A29) | Service worker só cacheia shell e assets públicos versionados; nenhum dado do usuário entra no Cache Storage; não há API autenticada nem logout (não há conta) |
| Acessibilidade | Labels em todos os inputs, contraste ≥ 4.5:1 (esmeralda/âmbar sobre verde-claro/branco), navegação por teclado, `role="alert"`/`role="status"`, skip link, `prefers-reduced-motion` |
| Honestidade (anti-golpe) | O app avisa em tela e no README que NÃO consulta o portal e NÃO emite guia; orienta pagar só pela guia oficial; os juros são marcados como estimativa (Selic) |

## Mapeamento OWASP Top 10:2025 (A30)

| Categoria | Status neste projeto |
|---|---|
| A01 Broken Access Control | N/A — não há conta, dado multiusuário nem autorização. |
| A02 Security Misconfiguration | Coberto — CSP via meta, sem dependência externa em runtime, CI com permissões mínimas. |
| A03 Software Supply Chain Failures | Coberto — lockfile, npm audit + Trivy + Dependabot + Actions por SHA + SBOM. |
| A04 Cryptographic Failures | N/A — não há dado sensível em trânsito ou repouso em servidor; dado local fica no IndexedDB do aparelho. |
| A05 Injection | Coberto — Zod em toda entrada; sem SQL, sem `eval`, sem `innerHTML`; CSV validado linha a linha. |
| A06 Insecure Design | Coberto — minimização de dados, sem segredo, cálculo em centavos, regras versionadas. |
| A07 Authentication Failures | N/A — não há autenticação (não há conta). |
| A08 Software or Data Integrity Failures | Coberto — SHA pins nas Actions, SARIF do Semgrep no code scanning, Gitleaks. |
| A09 Security Logging and Alerting Failures | Parcial — sem servidor, não há log central; o histórico local registra as ações do usuário; alertas do GitHub (Dependabot/code scanning) cobrem o repo. |
| A10 Mishandling of Exceptional Conditions | Coberto — entrada inválida vira erro tratado (nunca crash); dado ausente tem default; CSV com erro importa o resto e lista os erros. |

## Riscos aceitos (registrados, não ignorados)

1. **OSSF Scorecard sem publicação no webapp do OSSF (A18, P2).** A 1ª
   execução falhou com HTTP 400 do webapp: "workflow verification failed:
   global perm is set to write: permission for security-events is set to
   write". O workflow precisa de `security-events: write` para enviar o SARIF
   ao code scanning — e o webapp rejeita publicar resultados de workflows com
   essa permissão. Correção aplicada: `publish_results: false` no
   `scorecard.yml`; o SARIF continua sendo enviado ao code scanning do GitHub
   (onde a pontuação é acompanhada). O scorecard.dev não recebe os resultados
   deste repo — sem impacto na segurança do app. Gatilho de revisita: mudança
   na verificação do webapp do OSSF ou alternativa de publicação.
2. **Juros aproximados (1% ao mês), não a Selic acumulada.** O valor oficial
   usa a Selic diária, que o app offline não tem. Mitigação: aviso em tela e
   no README; parâmetro editável; o valor exato só sai no PGMEI. Revisita:
   quando houver fonte pública de Selic diária sem chave (ex.: API do BCB).
3. **Feriados não considerados no calendário de vencimentos.** Variam por
   município. Mitigação: aviso em tela e no README; a regra de fim de semana
   está implementada. Revisita: se houver base pública de feriados nacionais.
4. **Sem backup automático.** Limpar os dados do navegador apaga tudo.
   Mitigação: exportação/importação em JSON na v1 + aviso no README/SECURITY.md.
5. **iOS pode apagar o IndexedDB sob pressão de espaço.** Fora do controle
   do app. Mitigação: mesmo backup da v1.
6. **Trivy e npm audit só cobrem vulnerabilidades conhecidas.** Zero-day em
   dependência não é detectado. Mitigação: Dependabot contínuo + poucas
   dependências diretas.

## Itens da baseline que NÃO se aplicam (seção 2 — com motivo)

| Item | Motivo |
|---|---|
| B1 (autenticação), B2 (RLS), B3/B4 (criptografia lado servidor), B6 (audit logging), B8 (rate limiting), B9 (validação server-side), B10 (injeção server-side), B12 (backup de banco), B13 (pagamentos) | Não há servidor, banco, conta ou pagamento — o app é 100% local. |
| B5 (segredos em env) | Não há segredo. Chaves de build (se houver) vivem só em GitHub Secret. |
| B7 (LGPD) | Não há dado pessoal coletado (sem CNPJ/CPF/e-mail/nome); o faturamento é opcional e local. A exportação/apagamento dos próprios dados funciona (exportar JSON / apagar tudo). |
| B11 (upload) | Não há upload de arquivo para servidor — só importação local de CSV, validada. |
| B14–B29 (Supabase/Storage/Realtime/Edge/MP) | Não há Supabase nem back-end. |

## Teste adversário (A21 — executado, com suíte automatizada)

O relatório completo está em `docs/adversarial-test.md`, com a suíte em
`tests/adversarial.test.tsx` (21 vetores, executada pelo `npm test` a cada
CI). Resumo do que foi tentado em 2026-12-07, antes do primeiro push
público e de novo na correção dos gaps da auditoria de baseline:

| Vetor | Resultado |
|---|---|
| Competência malformada (`2026-13`, `nov/2026`, string gigante) | Rejeitada com erro tratado (Zod) — sem crash. |
| Valor negativo / gigante / com casas decimais demais (`-10`, `99999999`, `10,123`) | Rejeitado (Zod + `parseBRLToCents`). |
| CSV com linha malformada, valor inválido e injeção de texto (`; DROP TABLE`) | Linha ignorada com erro listado; o resto importa; nada é executado. |
| CSV gigante (> 200 KB) | Recusado antes de processar. |
| Data de pagamento inválida / ausente com "pago" marcado | Rejeitada com erro tratado. |
| Configurações com multa de 50%/dia ou teto de 200% | Rejeitadas (Zod: multa ≤ 5%, teto ≤ 100%). |
| Feriado/fim de semana no vencimento | Fim de semana desloca para segunda; feriado é limitação documentada (não falha aberta — o app avisa). |
| Apagar todos os dados sem querer | Exige dois cliques (confirmação) e avisa sobre o backup. |
| Chave `__proto__` em `dasOverrideCents` (prototype pollution) | Descartada pelo Zod; nada vaza para `Object.prototype`. |
| XSS na exibição (`<img src=x onerror=…>` na competência) | Aparece como texto — o React escapa; não há `dangerouslySetInnerHTML`, `innerHTML` nem `eval(` em `src/`. |
| Dias de atraso `NaN`/`Infinity` no cálculo | Lança `TypeError` cedo — nunca chega `NaN` na tela. |

Nenhum vetor burlado. O relatório completo está em
`docs/adversarial-test.md`; reexecutar a cada release (`npm test`).

- **Canary token (A49):** PLANTADA 11/12 — URL: https://canarytokens.com/stuff/about/xpp4xmjni6b226nfkmymdw9lf/contact.php alerta para victorduarterabelo@gmail.com (tipo URL, nunca credencial). Se ela for acessada, alguém está bisbilhotando o repositório.

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: auth, dados, web.
Nível ASVS (A58): L2 (login/dados ou MCP/IA). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; fuzz em CI; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): sem LLM/agente/MCP neste repo: linhas 14–17/36–37 N/A por superfície (A59).
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | aplicável | controles da baseline + evidência em CI (ver acima) |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 5 | XSS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | aplicável | controles da baseline + evidência em CI (ver acima) |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | aplicável | controles da baseline + evidência em CI (ver acima) |
| 11 | Desserialização/upload/path traversal | N/A | superfície inexistente neste repo (backend/desktop/mcp) — nunca por improbabilidade |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | aplicável | controles da baseline + evidência em CI (ver acima) |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | aplicável | controles da baseline + evidência em CI (ver acima) |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | aplicável | controles da baseline + evidência em CI (ver acima) |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | aplicável | controles da baseline + evidência em CI (ver acima) |
| 39 | Log forjado/ausente | aplicável | controles da baseline + evidência em CI (ver acima) |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |
