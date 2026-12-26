# SLO e recuperação — DAS do MEI em dia

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Orçamento de erro e consequência (ESP-10, 2026-12-26)

O MEI abre este PWA para responder uma pergunta: estou em dia ou
perto da exclusão? SLO: 99% das verificações horárias da página em
30 dias, funcionamento offline depois da primeira carga e tabela do
DAS vigente para o ano consultado. Orçamento: 1% das verificações
da janela. Estourado, param tela nova, gráfico novo e redesenho:
só entra correção urgente nomeada pelo mantenedor (status de mês
errado, multa e juros calculados a menor, risco de exclusão
subestimado) e correção de segurança, até sete dias seguidos
verdes. Quem declara e libera é o mantenedor, registrando aqui.
Mês atrasado exibido como em dia não consome orçamento: é
incidente, porque o MEI deixa de regularizar confiando na tela.
