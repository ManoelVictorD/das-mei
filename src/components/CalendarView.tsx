/**
 * CalendarView.tsx — o calendário de vencimentos do ano, interativo.
 *
 * 12 cartões (um por competência), cada um com o dia de vencimento, o valor
 * do DAS e o status. Clicar num mês abre o detalhe: vencimento exato, multa
 * e juros estimados se estiver atrasado, e o que fazer. O mês atual e o
 * próximo vencimento ficam em destaque.
 */
import { useMemo, useState } from 'react';
import { calendarioDoAno, diasAtraso, resumirMes, type MesResumo } from '../lib/dasCalc';
import { formatCompetenciaLongo, formatData, hojeUtc, mesAtualKey } from '../lib/format';
import { formatBRL } from '../lib/money';
import type { Atividade } from '../lib/taxRules';
import { Badge, HonestNote, type BadgeTone } from './ui';

const MESES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function toneDoStatus(status: MesResumo['status']): BadgeTone {
  return status === 'pago' ? 'ok' : status === 'atrasado' ? 'bad' : status === 'vencendo' ? 'warn' : 'info';
}

function rotuloDoStatus(status: MesResumo['status']): string {
  return status === 'pago' ? 'Pago' : status === 'atrasado' ? 'Em atraso' : status === 'vencendo' ? 'Vence em breve' : 'Em dia';
}

export function CalendarView({
  ano,
  atividade,
  registros,
  onMarcarPago,
}: {
  ano: number;
  atividade: Atividade;
  /** Mapa competência -> { pago, pagoEm } vindo do banco local. */
  registros: Map<string, { pago: boolean; pagoEm: string | null }>;
  onMarcarPago: (competencia: string) => void;
}) {
  const hoje = hojeUtc();
  const [selecionada, setSelecionada] = useState<string>(mesAtualKey());
  const meses = useMemo(() => calendarioDoAno(ano, atividade), [ano, atividade]);

  const resumoSelecionado = useMemo(() => {
    const reg = registros.get(selecionada);
    return resumirMes(
      selecionada,
      atividade,
      reg?.pago && reg.pagoEm ? new Date(`${reg.pagoEm}T12:00:00Z`) : null,
      hoje,
    );
  }, [selecionada, registros, atividade, hoje]);

  const proximo = useMemo(() => {
    const futuros = meses.filter((m) => m.vencimento.getTime() >= hoje.getTime());
    return futuros[0]?.competencia ?? null;
  }, [meses, hoje]);

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6" role="list">
        {meses.map((m) => {
          const reg = registros.get(m.competencia);
          const resumo = resumirMes(
            m.competencia,
            atividade,
            reg?.pago && reg.pagoEm ? new Date(`${reg.pagoEm}T12:00:00Z`) : null,
            hoje,
          );
          const status = resumo?.status ?? 'em-dia';
          const isSelecionado = selecionada === m.competencia;
          const isProximo = proximo === m.competencia;
          return (
            <button
              key={m.competencia}
              role="listitem"
              onClick={() => setSelecionada(m.competencia)}
              aria-pressed={isSelecionado}
              aria-label={`${formatCompetenciaLongo(m.competencia)} — vence ${formatData(m.vencimento)} — ${rotuloDoStatus(status)}`}
              className={`card-3d rounded-2xl border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800 ${
                isSelecionado
                  ? 'border-pine-800 bg-pine-50 ring-2 ring-pine-800/40'
                  : 'border-slate-200 bg-white hover:border-pine-600'
              }`}
            >
              <span className="flex items-center justify-between gap-1">
                <span className="font-display text-sm font-extrabold uppercase text-ink-900">
                  {MESES_CURTO[m.mes - 1]}
                </span>
                {isProximo ? (
                  <span className="rounded-full bg-honey-500 px-2 py-0.5 text-[10px] font-extrabold uppercase text-pine-950">
                    próximo
                  </span>
                ) : null}
              </span>
              <span className="mt-1 block text-xs text-ink-500">
                vence dia <strong className="text-ink-900">{m.vencimento.getUTCDate()}</strong>
              </span>
              <span className="mt-0.5 block text-sm font-bold text-pine-800">{formatBRL(m.dasCents)}</span>
              <span className="mt-2 block">
                <Badge tone={toneDoStatus(status)}>{rotuloDoStatus(status)}</Badge>
              </span>
            </button>
          );
        })}
      </div>

      {resumoSelecionado ? (
        <div className="rise-in mt-4 rounded-2xl border border-pine-800/20 bg-pine-50 p-5" key={resumoSelecionado.competencia}>
          <h3 className="font-display text-base font-extrabold text-ink-900">
            {formatCompetenciaLongo(resumoSelecionado.competencia)}
          </h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs font-bold uppercase text-ink-400">Vencimento</dt>
              <dd className="font-bold text-ink-900">{formatData(resumoSelecionado.vencimento)}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase text-ink-400">Valor do DAS</dt>
              <dd className="font-bold text-ink-900">{formatBRL(resumoSelecionado.dasCents)}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase text-ink-400">Status</dt>
              <dd>
                <Badge tone={toneDoStatus(resumoSelecionado.status)}>{rotuloDoStatus(resumoSelecionado.status)}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase text-ink-400">Dias de atraso</dt>
              <dd className="font-bold text-ink-900">
                {resumoSelecionado.status === 'atrasado'
                  ? `${diasAtraso(resumoSelecionado.vencimento, hoje)} dias`
                  : '—'}
              </dd>
            </div>
          </dl>
          {resumoSelecionado.encargos ? (
            <div className="mt-4 rounded-xl bg-white p-4">
              <p className="text-sm font-bold text-ink-900">Se pagar hoje, o valor estimado é:</p>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-500">DAS</dt>
                  <dd className="font-bold">{formatBRL(resumoSelecionado.encargos.dasCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-500">Multa (0,33% ao dia, teto de 20%)</dt>
                  <dd className="font-bold text-danger-600">+ {formatBRL(resumoSelecionado.encargos.multaCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-500">Juros (aprox. 1% ao mês)</dt>
                  <dd className="font-bold text-danger-600">+ {formatBRL(resumoSelecionado.encargos.jurosCents)}</dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <dt className="font-bold text-ink-900">Total estimado</dt>
                  <dd className="font-display text-base font-extrabold text-pine-800">
                    {formatBRL(resumoSelecionado.encargos.totalCents)}
                  </dd>
                </div>
              </dl>
              <div className="mt-3">
                <HonestNote>
                  Estimativa: a multa segue a regra oficial (0,33% ao dia, teto de 20%), mas os
                  juros oficiais usam a Selic acumulada. O valor exato só sai no Portal do
                  Simples Nacional (PGMEI). Pague pela guia oficial — nunca por boleto ou Pix
                  recebido por mensagem.
                </HonestNote>
              </div>
            </div>
          ) : null}
          {resumoSelecionado.status !== 'pago' ? (
            <button
              onClick={() => onMarcarPago(resumoSelecionado.competencia)}
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-pine-800 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-pine-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800 focus-visible:ring-offset-2"
            >
              Marcar como pago
            </button>
          ) : (
            <p className="mt-4 text-sm font-bold text-pine-700">
              Pago em {resumoSelecionado.pagoEm ? formatData(resumoSelecionado.pagoEm) : '—'}. Guarde o comprovante.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
