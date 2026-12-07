/**
 * Configuracoes.tsx — atividade, faturamento, valores e parâmetros editáveis,
 * backup (exportar/importar JSON) e apagar dados. Tudo local.
 */
import { useState } from 'react';
import { clearAllData, exportJson, getSettings, logHistory, saveSettings, type SettingsRecord } from '../db/db';
import { formatBRL, parseBRLToCents } from '../lib/money';
import { atividadeOptions, settingsInputSchema } from '../lib/schemas';
import { DAS_TABLES, MULTA_JUROS_PADRAO, TAX_RULES_VERIFIED_AT, TAX_RULES_VERSION, dasMensalCents } from '../lib/taxRules';
import { Button, Card, Field, HonestNote, SectionTitle, inputClass } from '../components/ui';

export function Configuracoes({ settings }: { settings: SettingsRecord }) {
  const [atividade, setAtividade] = useState(settings.atividade);
  const [faturamentoTexto, setFaturamentoTexto] = useState(
    settings.faturamentoAnualCents === null ? '' : formatBRL(settings.faturamentoAnualCents).replace('R$', '').trim(),
  );
  const [das2026Texto, setDas2026Texto] = useState(
    String((settings.dasOverrideCents['2026'] ?? dasMensalCents(settings.atividade, 2026)) / 100).replace('.', ','),
  );
  const [multaTexto, setMultaTexto] = useState(String(settings.multaDiaria * 100).replace('.', ','));
  const [tetoTexto, setTetoTexto] = useState(String(settings.multaTeto * 100).replace('.', ','));
  const [jurosTexto, setJurosTexto] = useState(String(settings.jurosMensal * 100).replace('.', ','));
  const [msg, setMsg] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmandoApagar, setConfirmandoApagar] = useState(false);

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErro(null);
    const faturamentoCents = faturamentoTexto.trim() === '' ? null : parseBRLToCents(faturamentoTexto);
    const das2026Cents = parseBRLToCents(das2026Texto);
    const multaDiaria = Number(multaTexto.replace(',', '.')) / 100;
    const multaTeto = Number(tetoTexto.replace(',', '.')) / 100;
    const jurosMensal = Number(jurosTexto.replace(',', '.')) / 100;
    if (faturamentoTexto.trim() !== '' && faturamentoCents === null) {
      setErro('Faturamento inválido — use o formato 81000,00.');
      return;
    }
    if (das2026Cents === null) {
      setErro('Valor do DAS 2026 inválido.');
      return;
    }
    const parsed = settingsInputSchema.safeParse({
      atividade,
      faturamentoAnualCents: faturamentoCents,
      multaDiaria,
      multaTeto,
      jurosMensal,
      dasOverrideCents: { '2026': das2026Cents },
    });
    if (!parsed.success) {
      setErro(parsed.error.issues.map((i) => i.message).join(' '));
      return;
    }
    await saveSettings({
      atividade: parsed.data.atividade,
      faturamentoAnualCents: parsed.data.faturamentoAnualCents,
      multaDiaria: parsed.data.multaDiaria,
      multaTeto: parsed.data.multaTeto,
      jurosMensal: parsed.data.jurosMensal,
      dasOverrideCents: parsed.data.dasOverrideCents,
    });
    await logHistory('config', 'Configurações atualizadas (atividade, faturamento, valores e parâmetros).');
    setMsg('Configurações salvas. Os cálculos já usam os novos valores.');
  }

  async function handleExportar() {
    const json = await exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'das-mei-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Backup exportado (das-mei-backup.json). Guarde-o num lugar seguro.');
  }

  async function handleApagar() {
    if (!confirmandoApagar) {
      setConfirmandoApagar(true);
      return;
    }
    await clearAllData();
    await getSettings();
    setConfirmandoApagar(false);
    setMsg('Todos os dados locais foram apagados. O app voltou ao estado inicial.');
  }

  return (
    <div className="space-y-5">
      <Card>
        <SectionTitle sub="A atividade define o valor mensal do DAS. O faturamento anual alimenta o alerta de desenquadramento.">
          Seu MEI
        </SectionTitle>
        <form onSubmit={handleSalvar} className="space-y-4" noValidate>
          <Field label="Atividade">
            <select
              className={inputClass}
              value={atividade}
              onChange={(e) => {
                const nova = e.target.value as typeof atividade;
                setAtividade(nova);
                setDas2026Texto(String(dasMensalCents(nova, 2026) / 100).replace('.', ','));
              }}
              aria-label="Atividade do MEI"
            >
              {atividadeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Faturamento anual (R$) — opcional" hint="Em 2026 o limite do MEI é R$ 81.000 por ano. Informe para o app avisar se você passar do limite.">
            <input
              className={inputClass}
              inputMode="decimal"
              placeholder="Ex.: 60000,00"
              value={faturamentoTexto}
              maxLength={14}
              onChange={(e) => setFaturamentoTexto(e.target.value)}
              aria-label="Faturamento anual em reais"
            />
          </Field>

          <h3 className="font-display pt-2 text-sm font-extrabold uppercase tracking-wide text-ink-900">
            Valores e parâmetros (editáveis)
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="DAS mensal 2026 (R$)" hint="Valor oficial para a atividade escolhida. Corrija aqui se a Receita mudar o valor.">
              <input
                className={inputClass}
                inputMode="decimal"
                value={das2026Texto}
                maxLength={10}
                onChange={(e) => setDas2026Texto(e.target.value)}
                aria-label="Valor do DAS mensal de 2026 em reais"
              />
            </Field>
            <Field label="Multa por dia de atraso (%)" hint="Regra oficial: 0,33% ao dia.">
              <input
                className={inputClass}
                inputMode="decimal"
                value={multaTexto}
                maxLength={6}
                onChange={(e) => setMultaTexto(e.target.value)}
                aria-label="Multa por dia de atraso em porcentagem"
              />
            </Field>
            <Field label="Teto da multa (%)" hint="Regra oficial: 20% do valor do DAS.">
              <input
                className={inputClass}
                inputMode="decimal"
                value={tetoTexto}
                maxLength={6}
                onChange={(e) => setTetoTexto(e.target.value)}
                aria-label="Teto da multa em porcentagem"
              />
            </Field>
            <Field label="Juros ao mês (%)" hint="Aproximação: 1% ao mês. O oficial usa a Selic acumulada — veja o aviso no painel.">
              <input
                className={inputClass}
                inputMode="decimal"
                value={jurosTexto}
                maxLength={6}
                onChange={(e) => setJurosTexto(e.target.value)}
                aria-label="Juros ao mês em porcentagem"
              />
            </Field>
          </div>

          {erro ? (
            <p role="alert" className="rounded-xl bg-danger-100 px-4 py-3 text-sm font-bold text-red-800">
              {erro}
            </p>
          ) : null}
          {msg ? (
            <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-900">
              {msg}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Salvar configurações</Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setMultaTexto(String(MULTA_JUROS_PADRAO.multaDiaria * 100).replace('.', ','));
                setTetoTexto(String(MULTA_JUROS_PADRAO.multaTeto * 100).replace('.', ','));
                setJurosTexto(String(MULTA_JUROS_PADRAO.jurosMensal * 100).replace('.', ','));
              }}
            >
              Restaurar parâmetros oficiais
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <SectionTitle sub="Os dados vivem só no seu aparelho. Faça backup antes de trocar de celular ou limpar o navegador.">
          Backup e dados
        </SectionTitle>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void handleExportar()}>
            Exportar backup (JSON)
          </Button>
          <Button
            variant="danger"
            onClick={() => void handleApagar()}
          >
            {confirmandoApagar ? 'Clique de novo para confirmar que quer apagar tudo' : 'Apagar todos os dados'}
          </Button>
        </div>
        {confirmandoApagar ? (
          <p role="alert" className="mt-3 rounded-xl bg-danger-100 px-4 py-3 text-sm font-bold text-red-800">
            Atenção: isso apaga meses, configurações e histórico deste aparelho, sem volta. Exporte
            o backup antes, se quiser guardar.
          </p>
        ) : null}
      </Card>

      <Card>
        <SectionTitle sub={`Regras tributárias versão ${TAX_RULES_VERSION}, verificadas em ${TAX_RULES_VERIFIED_AT}.`}>
          Sobre as regras e os valores
        </SectionTitle>
        <ul className="space-y-2 text-sm leading-relaxed text-ink-700">
          {DAS_TABLES.map((t) => (
            <li key={t.ano}>
              <strong className="text-ink-900">DAS {t.ano}:</strong> comércio/indústria{' '}
              {formatBRL(t.valoresCents['comercio-industria'])} · serviços{' '}
              {formatBRL(t.valoresCents.servicos)} · comércio e serviços{' '}
              {formatBRL(t.valoresCents['comercio-servicos'])} · caminhoneiro{' '}
              {formatBRL(t.valoresCents.caminhoneiro)} (municipal; varia por carga e destino).
            </li>
          ))}
          <li>
            <strong className="text-ink-900">Fontes:</strong> Receita Federal (salário mínimo
            R$ 1.621,00 em 2026, Decreto 12.797/2025; valores do DAS por atividade), Lei
            Complementar 123/2006 (limite de faturamento) e Lei 9.430/1996, art. 61 (multa de
            mora). Valores confirmados em Nubank, Serasa, Mercado Pago e Nith em 2026-12-07.
          </li>
        </ul>
        <div className="mt-4">
          <HonestNote>
            O app não consulta o Portal do Simples Nacional e não emite guia. Para pagar, use
            sempre o PGMEI no Portal do Simples Nacional, com login gov.br — nunca pague boleto
            ou Pix recebido por mensagem.
          </HonestNote>
        </div>
      </Card>
    </div>
  );
}
