/**
 * MonthForm.tsx — registrar um mês de DAS (competência, valor, situação).
 * Toda entrada é validada com Zod antes de chegar ao banco.
 */
import { useState } from 'react';
import { mesDasInputSchema } from '../lib/schemas';
import { formatBRL, parseBRLToCents } from '../lib/money';
import { Button, Field, inputClass } from './ui';

export function MonthForm({
  anoSugerido,
  valorDas,
  onAdd,
}: {
  anoSugerido: number;
  valorDas: (ano: number) => number;
  onAdd: (input: { competencia: string; valorCents: number; pago: boolean; pagoEm: string | null }) => Promise<void>;
}) {
  const [competencia, setCompetencia] = useState('');
  const [valorTexto, setValorTexto] = useState('');
  const [pago, setPago] = useState(false);
  // Exibição pt-BR dd/mm/aaaa; o schema/banco seguem em ISO (aaaa-mm-dd).
  // O input nativo de data renderiza mm/dd/yyyy conforme o locale do
  // navegador — inglês em produto pt-BR (auditoria 16/12/2026).
  const [pagoEmBr, setPagoEmBr] = useState('');
  const pagoEm = (() => {
    const mm = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(pagoEmBr.trim());
    if (!mm) return '';
    const d = new Date(Date.UTC(Number(mm[3]), Number(mm[2]) - 1, Number(mm[1])));
    return d.getUTCFullYear() === Number(mm[3]) && d.getUTCMonth() === Number(mm[2]) - 1 &&
      d.getUTCDate() === Number(mm[1])
      ? `${mm[3]}-${mm[2]}-${mm[1]}`
      : '';
  })();
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  function preencherValorSugerido(comp: string) {
    const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(comp.trim());
    if (!m) return;
    setValorTexto(formatBRL(valorDas(Number(m[1]))).replace('R$', '').trim());
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setOk(null);
    const valorCents = parseBRLToCents(valorTexto);
    const parsed = mesDasInputSchema.safeParse({
      competencia: competencia.trim(),
      valorCents: valorCents ?? Number.NaN,
      pago,
      pagoEm: pago ? pagoEm || null : null,
    });
    if (!parsed.success) {
      setErro(parsed.error.issues.map((i) => i.message).join(' '));
      return;
    }
    if (pago && !pagoEm) {
      setErro('Informe a data do pagamento.');
      return;
    }
    await onAdd(parsed.data);
    setOk(`Competência ${parsed.data.competencia} registrada.`);
    setCompetencia('');
    setValorTexto('');
    setPago(false);
    setPagoEmBr('');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Competência (AAAA-MM)" hint={`Ex.: ${anoSugerido}-11 — o mês a que o DAS se refere.`}>
          <input
            className={inputClass}
            inputMode="numeric"
            placeholder={`${anoSugerido}-11`}
            value={competencia}
            maxLength={7}
            onChange={(e) => {
              setCompetencia(e.target.value);
              preencherValorSugerido(e.target.value);
            }}
            aria-label="Competência no formato AAAA-MM"
          />
        </Field>
        <Field label="Valor do DAS (R$)" hint="Preenchido com o valor oficial da atividade quando você digita a competência.">
          <input
            className={inputClass}
            inputMode="decimal"
            placeholder="86,05"
            value={valorTexto}
            maxLength={12}
            onChange={(e) => setValorTexto(e.target.value)}
            aria-label="Valor do DAS em reais"
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-ink-900">
          <input
            type="checkbox"
            checked={pago}
            onChange={(e) => setPago(e.target.checked)}
            className="h-5 w-5 accent-emerald-800"
          />
          Já paguei este DAS
        </label>
        {pago ? (
          <Field label="Data do pagamento">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="dd/mm/aaaa"
              className={inputClass}
              value={pagoEmBr}
              maxLength={10}
              onChange={(e) => {
                const digitos = e.target.value.replace(/\D/g, '').slice(0, 8);
                setPagoEmBr(
                  [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4)]
                    .filter(Boolean)
                    .join('/'),
                );
              }}
              aria-label="Data do pagamento em dd/mm/aaaa"
            />
          </Field>
        ) : null}
      </div>
      {erro ? (
        <p role="alert" className="rounded-xl bg-danger-100 px-4 py-3 text-sm font-bold text-red-800">
          {erro}
        </p>
      ) : null}
      {ok ? (
        <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-900">
          {ok}
        </p>
      ) : null}
      <Button type="submit">Registrar mês</Button>
    </form>
  );
}
