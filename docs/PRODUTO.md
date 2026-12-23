# Produto: DAS do MEI em dia

DAS do MEI em dia: situação, vencimentos e risco de exclusão do Simples Nacional, offline, em pt-BR. PWA.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## Árvore de oportunidade e solução (OST, A131)

North Star registrada nesta seção: MEIs que sabem a situação do DAS, o próximo vencimento e o risco de exclusão antes de atrasar. É definição registrada a partir da dor e das funcionalidades reais deste repositório, sem telemetria afirmada e sem número de uso inventado.

Resultado buscado, ligado à North Star: O MEI para de descobrir o atraso pelo medo da exclusão e passa a acompanhar vencimento, multa e regularização com antecedência.

Oportunidades, a partir da dor real:

1. O MEI não sabe se o DAS está em dia, quando vence nem o que acontece se atrasar, e a exclusão do Simples é o medo constante.
2. O Portal do Simples é confuso para quem só quer situação e vencimento, e a consulta oficial exige login gov.br.
3. Multa de 0,33% ao dia até 20% mais juros transforma esquecimento pequeno em dívida que cresce sem aviso.

Soluções comparadas:

| Solução | Veredito | Motivo |
|---|---|---|
| PWA offline com situação por competência, calendário, cálculo de multa e juros, medidor de risco e checklist de regularização (adotada) | Adotada | Trabalha com dado informado e regra oficial, sem prometer consulta que exige gov.br. |
| Consulta automática ao Portal do Simples com a senha do MEI | Descartada | Exigiria credencial gov.br de terceiro, risco grave e fora do permitido. |
| Lembrete genérico mensal sem situação nem cálculo | Descartada | Avisa a data, mas não diz quanto deve nem o risco acumulado. |
| Pagamento do DAS dentro do aplicativo | Adiada | Guia oficial e pagamento pertencem ao PGMEI; embutir pagamento criaria risco de boleto falso e de responsabilização. |

Teste de suposição: Suposição: o medidor de risco com motivos explicados faz o MEI regularizar antes do próximo vencimento. Teste: apresentar situações com atraso crescente e pedir a próxima ação escolhida. Limiar declarado como hipótese: pelo menos 7 em 10 escolhem emitir a guia oficial ou parcelar, e nenhum escolhe pagar boleto recebido por mensagem. Abaixo disso, o checklist e o aviso antifraude são reforçados.

## Classificação de Kano (A158)

Origem declarada: hipótese registrada a partir do README e das funcionalidades reais do repositório, sem amostra de clientes e sem coeficiente de satisfação ou de insatisfação inventado. Coeficiente só entra quando houver o par de perguntas funcional e disfuncional aplicado a amostra real. Regra: funcionalidade Obrigatória incompleta reprova o lançamento; Indiferente ou Reversa não entram sem justificativa registrada.

| Funcionalidade | Classe de Kano | Justificativa |
|---|---|---|
| Calendário de vencimento todo dia 20 com ajuste de fim de semana | Obrigatória | Data errada gera atraso que o aplicativo prometia evitar. |
| Cálculo de multa e juros por mês em atraso com estimativa declarada | Obrigatória | Sem valor estimado e sem o limite da Selic, o MEI não dimensiona a dívida. |
| Aviso de que não consulta o Portal e de pagar só pela guia oficial | Obrigatória | Protege contra falsa oficialidade e golpe de boleto. |
| Medidor de risco de exclusão de 0 a 100 com motivos | Unidimensional | Quanto melhor a explicação do risco, mais cedo a regularização. |
| Checklist de regularização com progresso salvo | Unidimensional | Passo a passo claro aumenta a conclusão proporcionalmente à clareza. |
| Funcionamento offline instalável depois do primeiro acesso | Atrativa | MEI em campo ou sem internet continua consultando vencimento. |
| Valores e regras editáveis em configurações | Atrativa | Mudança de salário mínimo não deixa o aplicativo errado esperando versão nova. |
| Mascote animado comemorando pagamento | Indiferente | Não muda situação, vencimento nem risco. |
| Pedido de senha gov.br para sincronizar | Reversa | Credencial do MEI em aplicativo de terceiro é risco inaceitável. |
