/**
 * schemas.ts — validação de toda entrada do usuário (Zod v4).
 *
 * Toda entrada passa por aqui antes de chegar ao cálculo ou ao banco:
 * competência no formato AAAA-MM, valores em centavos dentro de faixa,
 * textos com limite de tamanho. Nada do que o usuário digita chega ao
 * cálculo sem validação — ver baseline A9.
 */
import { z } from 'zod';
import { parseCompetenciaKey } from './dasCalc';
import { parseDataIso } from './format';
import { parseBRLToCents } from './money';
import { ATIVIDADE_LABELS, type Atividade } from './taxRules';

export const MAX_TEXT_LENGTH = 120;

export const competenciaSchema = z
  .string({ error: 'Informe a competência (AAAA-MM).' })
  .trim()
  .refine((v) => parseCompetenciaKey(v) !== null, 'Competência inválida — use o formato AAAA-MM, ex.: 2026-11.')
  .refine((v) => {
    const p = parseCompetenciaKey(v);
    if (!p) return false;
    return p.ano >= 2020 && p.ano <= 2100;
  }, 'A competência precisa estar entre 2020 e 2100.');

export type CompetenciaInput = z.infer<typeof competenciaSchema>;

/** Valor em centavos inteiros: >= 0 e <= R$ 99.999,99. */
export const valorCentsSchema = z
  .number({ error: 'Informe um valor válido.' })
  .int('O valor precisa ser inteiro em centavos.')
  .min(0, 'O valor não pode ser negativo.')
  .max(9_999_999, 'Valor muito grande (máximo R$ 99.999,99).');

export const atividadeSchema = z.enum(
  ['comercio-industria', 'servicos', 'comercio-servicos', 'caminhoneiro'] as const,
  { error: 'Escolha a sua atividade.' },
);
export type AtividadeInput = z.infer<typeof atividadeSchema>;

export const atividadeOptions: { value: Atividade; label: string }[] = (
  Object.keys(ATIVIDADE_LABELS) as Atividade[]
).map((value) => ({ value, label: ATIVIDADE_LABELS[value] }));

/** Faturamento anual em centavos: >= 0 e <= R$ 9.999.999,99. */
export const faturamentoCentsSchema = z
  .number({ error: 'Informe um valor válido.' })
  .int('O faturamento precisa ser inteiro em centavos.')
  .min(0, 'O faturamento não pode ser negativo.')
  .max(999_999_999, 'Faturamento muito grande.');

const dataIsoSchema = z
  .string({ error: 'Informe uma data válida.' })
  // Validação estrita (AAAA-MM-DD com dia real), não Date.parse: o
  // Date.parse aceitava "2026-11-18'" (lixo após a data) e rolava
  // "2026-02-30" para 02/mar. Ver docs/adversarial-test.md (correção 4).
  .refine((v) => parseDataIso(v) !== null, 'Data inválida.');

/** Registro de um mês de DAS: competência + valor + situação. */
export const mesDasInputSchema = z.object({
  competencia: competenciaSchema,
  valorCents: valorCentsSchema,
  pago: z.boolean(),
  pagoEm: dataIsoSchema.nullable(),
});
export type MesDasInput = z.infer<typeof mesDasInputSchema>;

/** Importação em lote (CSV): uma linha por competência. */
export const csvRowSchema = z.object({
  competencia: competenciaSchema,
  valorCents: valorCentsSchema,
  pago: z.boolean(),
  pagoEm: dataIsoSchema.nullable(),
});
export type CsvRowInput = z.infer<typeof csvRowSchema>;

/** Configurações do app (atividade, faturamento, parâmetros editáveis). */
export const settingsInputSchema = z.object({
  atividade: atividadeSchema,
  faturamentoAnualCents: faturamentoCentsSchema.nullable(),
  multaDiaria: z.number().finite().positive().max(0.05),
  multaTeto: z.number().finite().positive().max(1),
  jurosMensal: z.number().finite().min(0).max(0.2),
  dasOverrideCents: z.record(z.string(), valorCentsSchema).default({}),
});
export type SettingsInput = z.infer<typeof settingsInputSchema>;

/**
 * Interpreta o CSV de importação. Formato por linha:
 * `AAAA-MM;valor em R$;pago (sim/não);data do pagamento (AAAA-MM-DD ou vazio)`
 * Linhas inválidas são devolvidas como erros (nunca quebram a importação).
 */
export function parseCsvImport(text: string): {
  rows: CsvRowInput[];
  errors: { linha: number; motivo: string }[];
} {
  const rows: CsvRowInput[] = [];
  const errors: { linha: number; motivo: string }[] = [];
  const vistas = new Map<string, number>(); // competência -> 1ª linha (14/12)
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, idx) => {
    const linha = idx + 1;
    const line = raw.trim();
    if (line === '') return;
    if (idx === 0 && /^compet/i.test(line)) return; // cabeçalho opcional
    const parts = line.split(';').map((p) => p.trim());
    if (parts.length < 3) {
      errors.push({ linha, motivo: 'A linha precisa de ao menos competência;valor;pago.' });
      return;
    }
    const [competencia, valorTexto, pagoTexto, pagoEmTexto] = parts;
    // O valor passa pelo mesmo parser do formulário (parseBRLToCents), não
    // por Number() direto: Number("0x10") valia 16 e Number("1e5") valia
    // 100000 — formatos que o formulário rejeita. Ver
    // docs/adversarial-test.md (vetor 13).
    const valorCents = parseBRLToCents(valorTexto ?? '');
    const parsed = csvRowSchema.safeParse({
      competencia,
      valorCents: valorCents ?? Number.NaN,
      pago: /^(sim|s|yes|y|1|pago)$/i.test(pagoTexto ?? ''),
      pagoEm: pagoEmTexto && pagoEmTexto !== '' ? pagoEmTexto : null,
    });
    if (!parsed.success) {
      errors.push({ linha, motivo: parsed.error.issues.map((i) => i.message).join(' ') });
      return;
    }
    // Duplicata dentro do próprio CSV (14/12): antes a última linha
    // sobrescrevia a primeira em silêncio. Agora é erro listado e a
    // primeira ocorrência é a que vale.
    const primeira = vistas.get(parsed.data.competencia);
    if (primeira !== undefined) {
      errors.push({
        linha,
        motivo: `Competência ${parsed.data.competencia} duplicada no arquivo (já está na linha ${primeira}); esta linha foi ignorada.`,
      });
      return;
    }
    vistas.set(parsed.data.competencia, linha);
    rows.push(parsed.data);
  });
  return { rows, errors };
}

/**
 * Conflitos da importação CSV com meses já registrados (14/12): importar
 * nunca sobrescreve competência existente em silêncio — em especial mês
 * já PAGO mudando de status. A tela mostra os conflitos e exige escolha
 * (manter os existentes ou substituir) antes de gravar qualquer linha.
 */
export interface CsvConflito {
  row: CsvRowInput;
  existentePago: boolean;
}

export function analisarConflitosCsv(
  rows: CsvRowInput[],
  existentes: { competencia: string; pago: boolean }[],
): { novos: CsvRowInput[]; conflitos: CsvConflito[] } {
  const mapa = new Map(existentes.map((e) => [e.competencia, e.pago]));
  const novos: CsvRowInput[] = [];
  const conflitos: CsvConflito[] = [];
  for (const row of rows) {
    const pago = mapa.get(row.competencia);
    if (pago === undefined) novos.push(row);
    else conflitos.push({ row, existentePago: pago });
  }
  return { novos, conflitos };
}

/**
 * Override manual do DAS por ano (14/12): salvar o ano corrente preserva
 * os overrides dos demais anos (antes a tela descartava todos os outros
 * e ficava presa em 2026).
 */
export function aplicarOverrideAno(
  overrides: Record<string, number>,
  ano: number,
  valorCents: number,
): Record<string, number> {
  return { ...overrides, [String(ano)]: valorCents };
}
