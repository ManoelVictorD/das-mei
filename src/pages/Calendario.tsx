/**
 * Calendario.tsx — o ano inteiro de vencimentos, num relance.
 */
import { useState } from 'react';
import { CalendarView } from '../components/CalendarView';
import { Button, Card, HonestNote, SectionTitle } from '../components/ui';
import { hojeUtc } from '../lib/format';
import type { Atividade } from '../lib/taxRules';

export function Calendario({
  atividade,
  registros,
  onMarcarPago,
}: {
  atividade: Atividade;
  registros: Map<string, { pago: boolean; pagoEm: string | null }>;
  onMarcarPago: (competencia: string) => void;
}) {
  const [ano, setAno] = useState(() => hojeUtc().getUTCFullYear());
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitle sub="O DAS vence todo dia 20 do mês seguinte à competência. Se o dia 20 cair no fim de semana, o vencimento vai para a segunda-feira.">
            Calendário de vencimentos — {ano}
          </SectionTitle>
          <div className="flex gap-2" role="group" aria-label="Escolher o ano">
            <Button variant="ghost" onClick={() => setAno((a) => a - 1)} ariaLabel="Ano anterior">
              ← {ano - 1}
            </Button>
            <Button variant="ghost" onClick={() => setAno((a) => a + 1)} ariaLabel="Próximo ano">
              {ano + 1} →
            </Button>
          </div>
        </div>
        <CalendarView ano={ano} atividade={atividade} registros={registros} onMarcarPago={onMarcarPago} />
        <div className="mt-5">
          <HonestNote>
            Feriados municipais, estaduais e nacionais NÃO são considerados neste calendário
            (eles variam por cidade). Se o dia 20 cair num feriado, o vencimento oficial vai
            para o próximo dia útil — confirme a data exata no Portal do Simples Nacional.
          </HonestNote>
        </div>
      </Card>

      <Card>
        <SectionTitle sub="O que lembrar, sem susto.">
          Datas que não podem passar
        </SectionTitle>
        <ul className="space-y-2 text-sm leading-relaxed text-ink-700">
          <li>
            <strong className="text-ink-900">Todo dia 20:</strong> vence o DAS da competência do
            mês anterior.
          </li>
          <li>
            <strong className="text-ink-900">31 de maio:</strong> vence a DASN, a declaração anual
            do MEI (referente ao ano anterior).
          </li>
          <li>
            <strong className="text-ink-900">Setembro:</strong> é o mês em que a Receita Federal
            costuma notificar os MEIs com débitos — quem não regulariza no prazo pode ser
            excluído do Simples Nacional.
          </li>
        </ul>
      </Card>
    </div>
  );
}
