/**
 * Checklist.tsx — o passo a passo para regularizar o MEI.
 * Os itens marcados ficam salvos no aparelho (IndexedDB). Os links apontam
 * só para o Portal do Simples Nacional (oficial, verificado).
 */
import { useState } from 'react';

export interface ChecklistItem {
  id: string;
  titulo: string;
  detalhe: string;
  link?: { rotulo: string; href: string };
}

export const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'levantar',
    titulo: 'Levante todos os meses em aberto',
    detalhe:
      'O painel deste app já mostra cada mês, o vencimento e o total estimado com multa e juros. Anote o total antes de ir ao portal.',
  },
  {
    id: 'portal',
    titulo: 'Emita as guias em atraso no Portal do Simples Nacional (PGMEI)',
    detalhe:
      'A guia oficial é emitida no PGMEI, com login gov.br. O valor exato (com a Selic) só sai lá — a estimativa deste app é para planejar, não para pagar.',
    link: { rotulo: 'Abrir o Portal do Simples Nacional', href: 'https://www8.receita.fazenda.gov.br/simplesnacional/' },
  },
  {
    id: 'pagar-parcelar',
    titulo: 'Pague ou parcele os débitos',
    detalhe:
      'O parcelamento do MEI pode ser feito no próprio portal, em até 60 parcelas. Pagar à vista zera a multa futura; parcelar interrompe o crescimento da dívida.',
    link: { rotulo: 'Abrir o Portal do Simples Nacional', href: 'https://www8.receita.fazenda.gov.br/simplesnacional/' },
  },
  {
    id: 'dasn',
    titulo: 'Entregue a DASN em atraso, se houver',
    detalhe:
      'A Declaração Anual do MEI (DASN-SIMEI) vence em 31 de maio. Atraso na DASN também gera multa — e a declaração em dia é condição para continuar no Simples.',
  },
  {
    id: 'faturamento',
    titulo: 'Confira o faturamento anual',
    detalhe:
      'Em 2026 o limite é R$ 81.000 por ano (tolerância até R$ 97.200, com recolhimento da diferença). Acima disso, o desenquadramento é obrigatório — informe o faturamento em Configurações para o app avisar.',
  },
  {
    id: 'debito-automatico',
    titulo: 'Ative o débito automático ou um lembrete mensal',
    detalhe:
      'O DAS vence todo dia 20. Débito automático no banco ou um lembrete no dia 15 evita o próximo atraso. Este app funciona offline e mostra o próximo vencimento no painel.',
  },
  {
    id: 'comprovantes',
    titulo: 'Guarde os comprovantes de pagamento',
    detalhe:
      'Salve o PDF da guia paga e o comprovante. Se a Receita questionar um mês, o comprovante é a sua prova. Marque cada mês como pago aqui no app para manter o histórico.',
  },
];

export function Checklist({
  feitos,
  onToggle,
}: {
  feitos: string[];
  onToggle: (id: string, feito: boolean) => void;
}) {
  const [aberto, setAberto] = useState<string | null>(null);
  const total = CHECKLIST_ITEMS.length;
  const concluidos = CHECKLIST_ITEMS.filter((i) => feitos.includes(i.id)).length;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-ink-900">
          {concluidos} de {total} passos concluídos
        </p>
        <div className="h-2.5 w-40 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={concluidos} aria-valuemin={0} aria-valuemax={total} aria-label="Progresso da regularização">
          <div
            className="h-full rounded-full bg-pine-600 transition-all duration-500"
            style={{ width: `${total === 0 ? 0 : (concluidos / total) * 100}%` }}
          />
        </div>
      </div>
      <ol className="space-y-3">
        {CHECKLIST_ITEMS.map((item, idx) => {
          const feito = feitos.includes(item.id);
          const isAberto = aberto === item.id;
          return (
            <li
              key={item.id}
              className={`rounded-2xl border p-4 transition-colors ${feito ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white'}`}
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => onToggle(item.id, !feito)}
                  aria-pressed={feito}
                  aria-label={`${feito ? 'Desmarcar' : 'Marcar como feito'}: ${item.titulo}`}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800 ${
                    feito ? 'border-pine-700 bg-pine-700 text-white' : 'border-slate-300 bg-white text-transparent hover:border-pine-700'
                  }`}
                >
                  ✓
                </button>
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => setAberto(isAberto ? null : item.id)}
                    aria-expanded={isAberto}
                    className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800 rounded"
                  >
                    <span className={`font-display text-sm font-extrabold ${feito ? 'text-pine-800 line-through decoration-2' : 'text-ink-900'}`}>
                      {idx + 1}. {item.titulo}
                    </span>
                  </button>
                  {isAberto ? (
                    <div className="rise-in mt-2">
                      <p className="text-sm leading-relaxed text-ink-500">{item.detalhe}</p>
                      {item.link ? (
                        <a
                          href={item.link.href}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block rounded-lg bg-pine-800 px-3 py-2 text-xs font-bold text-white hover:bg-pine-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800"
                        >
                          {item.link.rotulo} ↗
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
