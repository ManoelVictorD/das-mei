import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  DEFAULT_SETTINGS,
  getSettings,
  logHistory,
  markMonthPaid,
  markMonthUnpaid,
  removeMonth,
  saveSettings,
  seedExampleIfEmpty,
  type HistoryRecord,
  type MesDasRecord,
  type SettingsRecord,
} from './db/db';
import { resumirMes, type MesResumo } from './lib/dasCalc';
import { formatDataCurta, hojeUtc } from './lib/format';
import { dasMensalCents } from './lib/taxRules';
import { Painel } from './pages/Painel';
import { MeusDas } from './pages/MeusDas';
import { Calendario } from './pages/Calendario';
import { Regularizar } from './pages/Regularizar';
import { Historico } from './pages/Historico';
import { Configuracoes } from './pages/Configuracoes';
import { Button } from './components/ui';

type Tab = 'painel' | 'meses' | 'calendario' | 'regularizar' | 'historico' | 'configuracoes';

const TABS: { id: Tab; label: string }[] = [
  { id: 'painel', label: 'Painel' },
  { id: 'meses', label: 'Meus DAS' },
  { id: 'calendario', label: 'Calendário' },
  { id: 'regularizar', label: 'Regularizar' },
  { id: 'historico', label: 'Histórico' },
  { id: 'configuracoes', label: 'Configurações' },
];

const EMPTY_MONTHS: MesDasRecord[] = [];
const EMPTY_HISTORY: HistoryRecord[] = [];

export default function App() {
  const [tab, setTab] = useState<Tab>('painel');
  const [seedMsg, setSeedMsg] = useState<string | null>(null);

  // Constantes de fallback estáveis: `?? []` inline criaria um array novo a
  // cada render e invalidaria os useMemo abaixo.
  const months = useLiveQuery(() => db.months.orderBy('competencia').toArray(), []) ?? EMPTY_MONTHS;
  const history = useLiveQuery(() => db.history.orderBy('createdAt').toArray(), []) ?? EMPTY_HISTORY;
  const settingsRow = useLiveQuery(() => db.settings.get(1), []);

  const hoje = useMemo(() => hojeUtc(), []);

  // Garante que a linha de configurações existe (cria os padrões na
  // primeira abertura). O useLiveQuery acima reage quando ela aparece.
  useEffect(() => {
    void getSettings();
  }, []);

  // Estado inicial pré-renderizado (CLS, AUD-04 21/12/2026): enquanto o
  // IndexedDB responde, o painel nasce com as configurações padrão (as
  // mesmas que getSettings grava na primeira abertura) em vez de um
  // bloco de carregamento curto. Antes, o rodapé nascia visível e era
  // empurrado para fora da tela quando o painel montava (CLS 0,116 no
  // desktop, 0,223 no tablet e 0,409 no mobile). Quando a linha real
  // chega, só os valores trocam, sem salto de layout.
  const effectiveSettings: SettingsRecord = settingsRow ?? {
    id: 1,
    ...DEFAULT_SETTINGS,
    updatedAt: 0,
  };

  /** Valor do DAS de um ano, respeitando a correção manual do usuário. */
  function valorDas(ano: number): number {
    return (
      effectiveSettings.dasOverrideCents[String(ano)] ??
      dasMensalCents(effectiveSettings.atividade, ano)
    );
  }

  const meses: MesResumo[] = useMemo(() => {
    const params = {
      multaDiaria: effectiveSettings.multaDiaria,
      multaTeto: effectiveSettings.multaTeto,
      jurosMensal: effectiveSettings.jurosMensal,
    };
    return months
      .map((m) =>
        resumirMes(
          m.competencia,
          effectiveSettings.atividade,
          m.pago && m.pagoEm ? new Date(`${m.pagoEm}T12:00:00Z`) : null,
          hoje,
          params,
          m.valorCents,
        ),
      )
      .filter((m): m is MesResumo => m !== null);
  }, [months, effectiveSettings, hoje]);

  const registros = useMemo(() => {
    const map = new Map<string, { pago: boolean; pagoEm: string | null }>();
    for (const m of months) map.set(m.competencia, { pago: m.pago === 1, pagoEm: m.pagoEm });
    return map;
  }, [months]);

  async function handleSeed() {
    const carregou = await seedExampleIfEmpty();
    setSeedMsg(
      carregou
        ? 'Exemplo carregado: mês retrasado em atraso, mês passado pago, mês corrente a vencer.'
        : 'Você já tem meses registrados — o exemplo só carrega no app vazio.',
    );
    setTab('meses');
  }

  async function handleMarcarPago(competencia: string) {
    const hojeIso = formatDataCurta(hoje).split('/').reverse().join('-');
    await markMonthPaid(competencia, hojeIso);
    await logHistory('pagamento', `DAS de ${competencia} marcado como pago em ${hojeIso}.`);
  }

  async function handleDesfazerPago(competencia: string) {
    await markMonthUnpaid(competencia);
    await logHistory('pagamento-desfeito', `Pagamento do DAS de ${competencia} desfeito.`);
  }

  async function handleExcluir(competencia: string) {
    await removeMonth(competencia);
    await logHistory('mes-excluido', `Competência ${competencia} excluída.`);
  }

  async function handleChecklist(id: string, feito: boolean) {
    const current = await getSettings();
    const feitos = feito
      ? [...new Set([...current.checklistFeitos, id])]
      : current.checklistFeitos.filter((f) => f !== id);
    await saveSettings({ checklistFeitos: feitos });
  }

  return (
    <div className="min-h-screen bg-pine-50 text-ink-900">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-honey-500 focus:px-4 focus:py-2 focus:font-bold focus:text-pine-950"
      >
        Pular para o conteúdo
      </a>
      <header className="border-b border-emerald-900/10 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-pine-900">
              DAS do MEI <span className="text-pine-600">em dia</span>
            </h1>
            <p className="text-sm text-ink-500">
              Situação do DAS, vencimentos e risco de exclusão do Simples Nacional — offline.
            </p>
          </div>
          <span className="pulse-ok inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-extrabold uppercase text-emerald-900">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-emerald-600" />
            100% offline · seus dados ficam no aparelho
          </span>
        </div>
        <nav className="mx-auto max-w-6xl px-4 pb-3" aria-label="Seções do app">
          <div className="flex flex-wrap gap-2" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-800 ${
                  tab === t.id ? 'bg-pine-800 text-white' : 'bg-emerald-100/70 text-pine-900 hover:bg-emerald-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main id="conteudo" className="mx-auto max-w-6xl px-4 py-6">
        {seedMsg ? (
          <p role="status" className="mb-4 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-900">
            {seedMsg}
          </p>
        ) : null}
        {tab === 'painel' ? (
          <Painel
            meses={meses}
            atividade={effectiveSettings.atividade}
            faturamentoAnualCents={effectiveSettings.faturamentoAnualCents}
            referencia={hoje}
            valorDas={valorDas}
            onCarregarExemplo={() => void handleSeed()}
            onIrParaMeses={() => setTab('meses')}
          />
        ) : null}
        {tab === 'meses' ? (
          <MeusDas
            meses={meses}
            valorDas={valorDas}
            onMarcarPago={(c) => void handleMarcarPago(c)}
            onDesfazerPago={(c) => void handleDesfazerPago(c)}
            onExcluir={(c) => void handleExcluir(c)}
          />
        ) : null}
        {tab === 'calendario' ? (
          <Calendario
            atividade={effectiveSettings.atividade}
            registros={registros}
            onMarcarPago={(c) => void handleMarcarPago(c)}
          />
        ) : null}
        {tab === 'regularizar' ? (
          <Regularizar
            feitos={effectiveSettings.checklistFeitos}
            onToggle={(id, feito) => void handleChecklist(id, feito)}
          />
        ) : null}
        {tab === 'historico' ? <Historico registros={history} /> : null}
        {tab === 'configuracoes' ? (
          <Configuracoes settings={effectiveSettings} />
        ) : null}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8">
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-5 text-xs leading-relaxed text-ink-500">
          <p className="font-bold text-ink-900">Antes de pagar, leia isto.</p>
          <p className="mt-1">
            Este app é uma ferramenta de <strong>acompanhamento</strong>: ele calcula multa e juros
            estimados e alerta sobre o risco de exclusão, a partir dos dados que você informa e
            das regras oficiais. Ele <strong>não consulta</strong> o Portal do Simples Nacional
            (que exige login gov.br) e <strong>não emite guia</strong>. Pague sempre pela guia
            oficial no Portal do Simples Nacional — nunca por boleto ou Pix recebido por mensagem.
            Regras tributárias versão 2026.1, verificadas em 2026-12-07. Em dúvida, fale com o seu
            contador.
          </p>
          <p className="mt-3">
            <Button variant="ghost" onClick={() => setTab('configuracoes')}>
              Ver fontes e valores oficiais
            </Button>
          </p>
        </div>
      </footer>
    </div>
  );
}
