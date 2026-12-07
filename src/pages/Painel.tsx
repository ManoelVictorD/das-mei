/**
 * Painel.tsx — o painel do MEI: próximo vencimento, medidor de risco,
 * totais e os meses mais urgentes. Tudo derivado dos dados locais.
 */
import { avaliarRisco, proximoVencimento, type MesResumo } from '../lib/dasCalc';
import { formatData } from '../lib/format';
import { formatBRL } from '../lib/money';
import { ATIVIDADE_LABELS, type Atividade } from '../lib/taxRules';
import { RiskGauge } from '../components/RiskGauge';
import { Button, Card, HonestNote, SectionTitle, Stat } from '../components/ui';

export function Painel({
  meses,
  atividade,
  faturamentoAnualCents,
  referencia,
  valorDas,
  onCarregarExemplo,
  onIrParaMeses,
}: {
  meses: MesResumo[];
  atividade: Atividade;
  faturamentoAnualCents: number | null;
  referencia: Date;
  valorDas: (ano: number) => number;
  onCarregarExemplo: () => void;
  onIrParaMeses: () => void;
}) {
  const risco = avaliarRisco({ meses, faturamentoAnualCents, atividade, referencia });
  const proximoBase = proximoVencimento(atividade, referencia);
  const proximo = { ...proximoBase, dasCents: valorDas(Number(proximoBase.competencia.slice(0, 4))) };
  const emAberto = meses.filter((m) => m.status !== 'pago');
  const pagos = meses.filter((m) => m.status === 'pago');
  const urgentes = [...meses]
    .filter((m) => m.status === 'atrasado')
    .sort((a, b) => a.vencimento.getTime() - b.vencimento.getTime())
    .slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Hero: próximo vencimento */}
      <div className="rise-in overflow-hidden rounded-2xl bg-pine-800 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-200">
          Próximo vencimento do DAS
        </p>
        <p className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">{formatData(proximo.vencimento)}</p>
        <p className="mt-2 text-sm text-emerald-100">
          {proximo.diasRestantes === 0
            ? 'Vence hoje — pague agora para não gerar multa.'
            : proximo.diasRestantes === 1
              ? 'Falta 1 dia para o vencimento.'
              : `Faltam ${proximo.diasRestantes} dias para o vencimento.`}{' '}
          Competência de {proximo.competencia.split('-')[1]}/{proximo.competencia.split('-')[0]} ·{' '}
          {formatBRL(proximo.dasCents)} · {ATIVIDADE_LABELS[atividade]}.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onIrParaMeses}>
            Ver meus meses de DAS
          </Button>
          {meses.length === 0 ? <Button variant="ghost" onClick={onCarregarExemplo} className="text-white hover:bg-white/10">Carregar exemplo</Button> : null}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Medidor de risco */}
        <Card className="lg:col-span-3">
          <SectionTitle sub="Tempo de atraso, valor em aberto e faturamento anual — calculado só com os seus dados locais.">
            Risco de exclusão do Simples Nacional
          </SectionTitle>
          <RiskGauge score={risco.score} nivel={risco.nivel} motivos={risco.motivos} />
        </Card>

        {/* Totais */}
        <Card className="lg:col-span-2">
          <SectionTitle sub="Somando todos os meses em aberto, com multa e juros estimados.">
            Quanto você deve
          </SectionTitle>
          <div className="space-y-4">
            <Stat
              label="Total em aberto (estimado)"
              value={formatBRL(risco.totalEmAbertoCents)}
              sub={`${emAberto.length} ${emAberto.length === 1 ? 'mês' : 'meses'} em aberto`}
              tone={risco.totalEmAbertoCents > 0 ? 'bad' : 'ok'}
            />
            <Stat
              label="Só de multa e juros"
              value={formatBRL(risco.totalEncargosCents)}
              sub="Multa de 0,33% ao dia (teto de 20%) + juros de aprox. 1% ao mês"
              tone={risco.totalEncargosCents > 0 ? 'warn' : 'ok'}
            />
            <Stat
              label="Meses pagos"
              value={String(pagos.length)}
              sub={meses.length === 0 ? 'Nenhum mês registrado ainda' : `de ${meses.length} registrados`}
              tone="ok"
            />
          </div>
          <div className="mt-5">
            <HonestNote>
              Os valores com multa e juros são ESTIMATIVAS. Os juros oficiais usam a Selic
              acumulada — o valor exato só sai na guia oficial do Portal do Simples Nacional
              (PGMEI).
            </HonestNote>
          </div>
        </Card>
      </div>

      {/* Meses mais urgentes */}
      {urgentes.length > 0 ? (
        <Card>
          <SectionTitle sub="Os atrasos mais antigos primeiro — regularizar estes reduz o risco mais rápido.">
            Mais urgentes
          </SectionTitle>
          <ul className="space-y-2">
            {urgentes.map((m) => (
              <li key={m.competencia} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-danger-100/60 px-4 py-3">
                <span className="text-sm font-bold text-ink-900">
                  Competência {m.competencia} · venceu em {formatData(m.vencimento)}
                </span>
                <span className="font-display text-sm font-extrabold text-danger-600">
                  {m.encargos ? formatBRL(m.encargos.totalCents) : formatBRL(m.dasCents)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Button onClick={onIrParaMeses}>Regularizar agora</Button>
          </div>
        </Card>
      ) : null}

      {meses.length === 0 ? (
        <Card>
          <SectionTitle sub="Comece registrando os seus meses de DAS — ou carregue o exemplo para ver o app funcionando.">
            Como começar
          </SectionTitle>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-700">
            <li>
              Vá em <strong>Meus DAS</strong> e registre cada mês: a competência (ex.: 2026-11),
              o valor e se já pagou.
            </li>
            <li>
              Se tiver muitos meses, use a <strong>importação por CSV</strong> (competência;
              valor;pago).
            </li>
            <li>
              O painel mostra o próximo vencimento, o total em aberto e o risco de exclusão —
              tudo offline, só no seu aparelho.
            </li>
          </ol>
          <div className="mt-4">
            <Button variant="secondary" onClick={onCarregarExemplo}>
              Carregar exemplo (3 meses)
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
