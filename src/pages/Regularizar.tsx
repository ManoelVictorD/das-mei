/**
 * Regularizar.tsx — o que é a exclusão do Simples Nacional e o passo a passo
 * para sair dela. Conteúdo educativo, com as fontes nas regras oficiais.
 */
import { Checklist } from '../components/Checklist';
import { Card, HonestNote, SectionTitle } from '../components/ui';

export function Regularizar({
  feitos,
  onToggle,
}: {
  feitos: string[];
  onToggle: (id: string, feito: boolean) => void;
}) {
  return (
    <div className="space-y-5">
      <Card>
        <SectionTitle sub="Entenda o risco antes de agir — e aja no passo a passo abaixo.">
          O que é a exclusão do Simples Nacional?
        </SectionTitle>
        <div className="space-y-3 text-sm leading-relaxed text-ink-700">
          <p>
            O MEI que fica com débitos do DAS em aberto pode ser <strong>excluído do Simples
            Nacional</strong> pela Receita Federal. A exclusão tira o MEI do regime simplificado:
            ele passa a recolher impostos como empresa comum, com mais burocracia e custo — e,
            na prática, o negócio pode ficar inviável.
          </p>
          <p>
            Antes de excluir, a Receita <strong>notifica</strong> o MEI (em geral no mês de
            setembro) e dá um prazo para regularizar os débitos. Quem paga ou parcela dentro do
            prazo <strong>permanece</strong> no Simples. Por isso o atraso não é só multa: é o
            risco de perder o regime.
          </p>
          <p>
            O outro gatilho é o <strong>faturamento</strong>: em 2026 o limite do MEI é de{' '}
            <strong>R$ 81.000 por ano</strong>, com tolerância até R$ 97.200 (pagando a diferença).
            Acima disso, o desenquadramento é obrigatório.
          </p>
        </div>
        <div className="mt-4">
          <HonestNote>
            Este app é uma ferramenta de acompanhamento e alerta — não é consultoria tributária
            nem decisão da Receita Federal. Em dúvida, confirme com o seu contador ou no Portal
            do Simples Nacional.
          </HonestNote>
        </div>
      </Card>

      <Card>
        <SectionTitle sub="Marque cada passo ao concluir — o progresso fica salvo no seu aparelho.">
          Passo a passo para regularizar
        </SectionTitle>
        <Checklist feitos={feitos} onToggle={onToggle} />
      </Card>
    </div>
  );
}
