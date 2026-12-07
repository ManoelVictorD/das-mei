/**
 * MonthsTable.tsx — a lista de meses registrados, com situação, encargos e
 * ações (marcar pago / desfazer / excluir). Tudo derivado das funções puras
 * de `dasCalc` — a tabela nunca calcula nada por conta própria.
 */
import { diasAtraso, type MesResumo } from '../lib/dasCalc';
import { formatCompetenciaLongo, formatData, hojeUtc } from '../lib/format';
import { formatBRL } from '../lib/money';
import { Badge, type BadgeTone } from './ui';

function toneDoStatus(status: MesResumo['status']): BadgeTone {
  return status === 'pago' ? 'ok' : status === 'atrasado' ? 'bad' : status === 'vencendo' ? 'warn' : 'info';
}

function rotuloDoStatus(status: MesResumo['status']): string {
  return status === 'pago' ? 'Pago' : status === 'atrasado' ? 'Em atraso' : status === 'vencendo' ? 'Vence em breve' : 'Em dia';
}

export function MonthsTable({
  meses,
  onMarcarPago,
  onDesfazerPago,
  onExcluir,
}: {
  meses: MesResumo[];
  onMarcarPago: (competencia: string) => void;
  onDesfazerPago: (competencia: string) => void;
  onExcluir: (competencia: string) => void;
}) {
  const hoje = hojeUtc();
  if (meses.length === 0) {
    return (
      <p className="rounded-xl bg-pine-50 px-4 py-6 text-center text-sm text-ink-500">
        Nenhum mês registrado ainda. Registre o primeiro mês acima — ou carregue o exemplo no
        painel para ver o app funcionando.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-ink-400">
            <th scope="col" className="py-2 pr-2">Competência</th>
            <th scope="col" className="py-2 pr-2">Vencimento</th>
            <th scope="col" className="py-2 pr-2">DAS</th>
            <th scope="col" className="py-2 pr-2">Multa + juros</th>
            <th scope="col" className="py-2 pr-2">Total estimado</th>
            <th scope="col" className="py-2 pr-2">Status</th>
            <th scope="col" className="py-2">Ações</th>
          </tr>
        </thead>
        <tbody>
          {meses.map((m) => (
            <tr key={m.competencia} className="border-b border-slate-100 last:border-0">
              <td className="py-3 pr-2 font-bold text-ink-900">{formatCompetenciaLongo(m.competencia)}</td>
              <td className="py-3 pr-2 text-ink-700">{formatData(m.vencimento)}</td>
              <td className="py-3 pr-2 text-ink-700">{formatBRL(m.dasCents)}</td>
              <td className="py-3 pr-2 text-ink-700">
                {m.encargos ? formatBRL(m.encargos.multaCents + m.encargos.jurosCents) : '—'}
              </td>
              <td className="py-3 pr-2 font-bold text-ink-900">
                {m.encargos ? formatBRL(m.encargos.totalCents) : formatBRL(m.dasCents)}
              </td>
              <td className="py-3 pr-2">
                <Badge tone={toneDoStatus(m.status)}>{rotuloDoStatus(m.status)}</Badge>
                {m.status === 'atrasado' ? (
                  <span className="mt-1 block text-xs text-danger-600">
                    {diasAtraso(m.vencimento, hoje)} dias de atraso
                  </span>
                ) : null}
                {m.status === 'pago' && m.pagoEm ? (
                  <span className="mt-1 block text-xs text-ink-400">pago em {formatData(m.pagoEm)}</span>
                ) : null}
              </td>
              <td className="py-3">
                <div className="flex flex-wrap gap-1.5">
                  {m.status !== 'pago' ? (
                    <button
                      onClick={() => onMarcarPago(m.competencia)}
                      className="rounded-lg bg-pine-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-pine-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800"
                    >
                      Marcar pago
                    </button>
                  ) : (
                    <button
                      onClick={() => onDesfazerPago(m.competencia)}
                      className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-ink-700 hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800"
                    >
                      Desfazer
                    </button>
                  )}
                  <button
                    onClick={() => onExcluir(m.competencia)}
                    className="rounded-lg bg-danger-100 px-2.5 py-1.5 text-xs font-bold text-red-800 hover:bg-red-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger-600"
                    aria-label={`Excluir ${formatCompetenciaLongo(m.competencia)}`}
                  >
                    Excluir
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
