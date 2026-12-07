/**
 * format.ts — formatação de datas e competências em pt-BR.
 * Todas as datas do app são UTC (dia 20, competência) para não depender do
 * fuso do aparelho.
 */

const MESES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_LONGO = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** "2026-11" -> "nov/2026". */
export function formatCompetencia(key: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (!m) return key;
  return `${MESES_CURTO[Number(m[2]) - 1]}/${m[1]}`;
}

/** "2026-11" -> "Novembro de 2026". */
export function formatCompetenciaLongo(key: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (!m) return key;
  return `${MESES_LONGO[Number(m[2]) - 1]} de ${m[1]}`;
}

/** Data UTC -> "20 de dezembro de 2026". */
export function formatData(date: Date): string {
  return `${date.getUTCDate()} de ${MESES_LONGO[date.getUTCMonth()]} de ${date.getUTCFullYear()}`;
}

/** Data UTC -> "20/12/2026". */
export function formatDataCurta(date: Date): string {
  const d = String(date.getUTCDate()).padStart(2, '0');
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${d}/${m}/${date.getUTCFullYear()}`;
}

/** "2026-12-07" -> Date UTC ao meio-dia (evita virada de fuso). */
export function parseDataIso(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) {
    return null;
  }
  return d;
}

/** Hoje, em UTC, sem a parte de hora. */
export function hojeUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** "2026-12" (ano-mês atual, UTC) — para o seletor de competência. */
export function mesAtualKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}
