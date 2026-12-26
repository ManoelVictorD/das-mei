# Privacidade — DAS do MEI em dia

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.

## Registro das operações de tratamento (art. 37 da LGPD, 2026-12-26)

Quem trata é o próprio MEI, no próprio aparelho. Operação: guardar
as competências do DAS (mês, atividade, data de pagamento e valor),
o faturamento anual informado e as preferências, em IndexedDB via
Dexie, para mostrar situação, vencimentos, encargos e risco de
exclusão do Simples Nacional. Finalidade: ele acompanhar a própria
regularidade. Base legal: legítimo interesse dele na própria
obrigação fiscal, com dado que ele mesmo lança. Compartilhamento:
nenhum; o PWA não tem conta nem servidor próprio e o cálculo roda no
aparelho, inclusive offline. Retenção: até ele apagar os dados do
site ou usar a exportação e limpeza da própria interface. Medidas:
sem telemetria, sem campo de CPF ou senha, backup só por arquivo
que ele gera e guarda onde quiser.
