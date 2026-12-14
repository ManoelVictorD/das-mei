/**
 * MeusDas.tsx — registrar meses, importar por CSV, ver a tabela e exportar.
 */
import { useMemo, useRef, useState } from 'react';
import { addMonth, logHistory } from '../db/db';
import { analisarConflitosCsv, parseCsvImport, type CsvConflito, type CsvRowInput } from '../lib/schemas';
import type { MesResumo } from '../lib/dasCalc';
import { hojeUtc } from '../lib/format';
import { MonthForm } from '../components/MonthForm';
import { MonthsTable } from '../components/MonthsTable';
import { Button, Card, HonestNote, SectionTitle } from '../components/ui';

export function MeusDas({
  meses,
  valorDas,
  onMarcarPago,
  onDesfazerPago,
  onExcluir,
}: {
  meses: MesResumo[];
  valorDas: (ano: number) => number;
  onMarcarPago: (competencia: string) => void;
  onDesfazerPago: (competencia: string) => void;
  onExcluir: (competencia: string) => void;
}) {
  const [csvResultado, setCsvResultado] = useState<string | null>(null);
  const [csvErros, setCsvErros] = useState<{ linha: number; motivo: string }[]>([]);
  const [csvPendente, setCsvPendente] = useState<{
    novos: CsvRowInput[];
    conflitos: CsvConflito[];
    errors: { linha: number; motivo: string }[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const anoSugerido = useMemo(() => hojeUtc().getUTCFullYear(), []);

  async function handleAdd(input: { competencia: string; valorCents: number; pago: boolean; pagoEm: string | null }) {
    await addMonth(input);
    await logHistory('mes-registrado', `Competência ${input.competencia} registrada (${input.pago ? 'paga' : 'em aberto'}).`);
  }

  async function handleCsvFile(file: File) {
    setCsvResultado(null);
    setCsvErros([]);
    // Teto ANTES de ler (auditoria 13/12): file.text() de um arquivo
    // gigante travava a aba antes da recusa.
    if (file.size > 200_000) {
      setCsvErros([{ linha: 0, motivo: 'Arquivo muito grande (máximo 200 KB).' }]);
      return;
    }
    const text = await file.text();
    if (text.length > 200_000) {
      setCsvErros([{ linha: 0, motivo: 'Arquivo muito grande (máximo 200 KB).' }]);
      return;
    }
    const { rows, errors } = parseCsvImport(text);
    // Conflito com mês já registrado (14/12): nada é gravado antes da
    // escolha — manter os existentes ou substituir os conflitos.
    const { novos, conflitos } = analisarConflitosCsv(
      rows,
      meses.map((m) => ({ competencia: m.competencia, pago: m.status === 'pago' })),
    );
    if (conflitos.length > 0) {
      setCsvPendente({ novos, conflitos, errors });
      return;
    }
    await gravarCsv(novos, errors, 0);
  }

  async function gravarCsv(
    rows: CsvRowInput[],
    errors: { linha: number; motivo: string }[],
    mantidos: number,
  ) {
    let importados = 0;
    for (const row of rows) {
      await addMonth({ competencia: row.competencia, valorCents: row.valorCents, pago: row.pago, pagoEm: row.pagoEm });
      importados += 1;
    }
    if (importados > 0) {
      await logHistory('csv-importado', `${importados} ${importados === 1 ? 'mês importado' : 'meses importados'} por CSV.`);
    }
    setCsvErros(errors);
    setCsvResultado(
      `${importados} ${importados === 1 ? 'mês importado' : 'meses importados'}` +
        `${mantidos > 0 ? ` · ${mantidos} ${mantidos === 1 ? 'conflito mantido como estava' : 'conflitos mantidos como estavam'}` : ''}` +
        `${errors.length > 0 ? ` · ${errors.length} ${errors.length === 1 ? 'linha ignorada' : 'linhas ignoradas'} (veja abaixo).` : '.'}`,
    );
    setCsvPendente(null);
  }

  return (
    <div className="space-y-5">
      <Card>
        <SectionTitle sub="Informe a situação de cada mês — o app calcula o resto. O valor é preenchido com o DAS oficial da sua atividade.">
          Registrar um mês de DAS
        </SectionTitle>
        <MonthForm anoSugerido={anoSugerido} valorDas={valorDas} onAdd={handleAdd} />
        <div className="mt-4">
          <HonestNote>
            Este app NÃO consulta o Portal do Simples Nacional (que exige login gov.br). Ele
            trabalha com os dados que você informa + as regras e o calendário oficiais. O valor
            está no acompanhamento, no cálculo e no alerta — não na consulta ao governo.
          </HonestNote>
        </div>
      </Card>

      <Card>
        <SectionTitle sub="Ordenado da competência mais antiga para a mais recente.">
          Seus meses de DAS
        </SectionTitle>
        <MonthsTable meses={meses} onMarcarPago={onMarcarPago} onDesfazerPago={onDesfazerPago} onExcluir={onExcluir} />
        <p className="mt-3 text-xs text-ink-400">
          Os encargos usam os parâmetros de Configurações (multa de 0,33% ao dia, teto de 20%,
          juros de aprox. 1% ao mês). Valores em centavos inteiros — sem erro de arredondamento.
        </p>
      </Card>

      <Card>
        <SectionTitle sub="Formato por linha: competência;valor em R$;pago (sim/não);data do pagamento (AAAA-MM-DD ou vazio). Ex.: 2026-09;86,05;não;">
          Importar meses por CSV
        </SectionTitle>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv,text/plain"
          className="hidden"
          aria-label="Arquivo CSV para importar"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleCsvFile(f);
            e.target.value = '';
          }}
        />
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          Escolher arquivo CSV
        </Button>
        {csvPendente ? (
          <div role="alert" className="mt-3 rounded-xl bg-danger-100 px-4 py-3 text-sm font-bold text-red-800">
            <p>
              {csvPendente.conflitos.length}{' '}
              {csvPendente.conflitos.length === 1 ? 'competência já existe' : 'competências já existem'}:{' '}
              {csvPendente.conflitos
                .map((c) => `${c.row.competencia}${c.existentePago ? ' (já paga!)' : ''}`)
                .join(', ')}
              . Importar por cima substituiria esses meses
              {csvPendente.conflitos.some((c) => c.existentePago)
                ? ', inclusive mês já pago mudando de status'
                : ''}
              . Nada foi gravado ainda — escolha:
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() =>
                  void gravarCsv(csvPendente.novos, csvPendente.errors, csvPendente.conflitos.length)
                }
              >
                Manter os existentes (importar só os novos)
              </Button>
              <Button
                variant="danger"
                onClick={() =>
                  void gravarCsv(
                    [...csvPendente.novos, ...csvPendente.conflitos.map((c) => c.row)],
                    csvPendente.errors,
                    0,
                  )
                }
              >
                Substituir os conflitos
              </Button>
              <Button variant="ghost" onClick={() => setCsvPendente(null)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : null}
        {csvResultado ? (
          <p role="status" className="mt-3 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-900">
            {csvResultado}
          </p>
        ) : null}
        {csvErros.length > 0 ? (
          <ul className="mt-3 space-y-1">
            {csvErros.map((e) => (
              <li key={e.linha} role="alert" className="rounded-lg bg-danger-100 px-3 py-2 text-xs font-bold text-red-800">
                Linha {e.linha}: {e.motivo}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
    </div>
  );
}
