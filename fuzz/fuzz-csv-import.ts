// A46 — fuzzing da importação de CSV do DAS (fast-check) (baseline v2.9).
//
// O alvo é `parseCsvImport` (src/lib/schemas.ts): lê o CSV de importação
// em lote que o usuário cola (entrada não confiável — arquivo/texto do
// usuário). O contrato documentado: linhas inválidas viram erros, nunca
// quebram a importação — a função NUNCA lança exceção. Cada linha aceita
// tem que estar dentro das faixas (competência 2020–2100, valor em
// centavos, data ISO real).
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { parseCsvImport } from '../src/lib/schemas';

const RUNS = Number(process.env.FUZZ_RUNS ?? 1000);

const validRowArb = fc.record({
  competencia: fc
    .tuple(fc.integer({ min: 2020, max: 2100 }), fc.integer({ min: 1, max: 12 }))
    .map(([y, m]) => `${y}-${String(m).padStart(2, '0')}`),
  valor: fc.integer({ min: 0, max: 99999 }).map((cents) => {
    const reais = Math.floor(cents / 100);
    const resto = cents % 100;
    return `${reais},${String(resto).padStart(2, '0')}`;
  }),
  pago: fc.constantFrom('sim', 'não'),
  pagoEm: fc.constant(''),
});

function assertInvariants(result: ReturnType<typeof parseCsvImport>): void {
  expect(Array.isArray(result.rows)).toBe(true);
  expect(Array.isArray(result.errors)).toBe(true);
  for (const row of result.rows) {
    expect(row.competencia).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    expect(Number.isInteger(row.valorCents)).toBe(true);
    expect(row.valorCents).toBeGreaterThanOrEqual(0);
    expect(row.valorCents).toBeLessThanOrEqual(9_999_999);
    expect(typeof row.pago).toBe('boolean');
    if (row.pagoEm !== null) {
      expect(row.pagoEm).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  }
}

describe('fuzz: parseCsvImport', () => {
  it('nunca lança exceção em texto arbitrário', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 2000 }), (raw) => {
        assertInvariants(parseCsvImport(raw));
      }),
      { numRuns: RUNS },
    );
  });

  it('aceita CSVs com linhas válidas', () => {
    // Competências únicas: desde 14/12 competência duplicada no arquivo
    // é erro listado (primeira ocorrência vale, ver schemas.ts) — sem
    // unicidade o gerador produzia duplicatas e a expectativa de
    // aceitação total falhava (ex.: 3 linhas geradas, 2 aceitas).
    fc.assert(
      fc.property(
        fc.uniqueArray(validRowArb, {
          minLength: 1,
          maxLength: 10,
          selector: (r) => r.competencia,
        }),
        (rows) => {
          const text = rows
            .map((r) => `${r.competencia};${r.valor};${r.pago};${r.pagoEm}`)
            .join('\n');
          const result = parseCsvImport(text);
          assertInvariants(result);
          expect(result.rows).toHaveLength(rows.length);
          expect(result.errors).toHaveLength(0);
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('competência duplicada vira erro, primeira ocorrência vale', () => {
    fc.assert(
      fc.property(
        fc.array(validRowArb, { minLength: 1, maxLength: 10 }),
        (rows) => {
          const text = rows
            .map((r) => `${r.competencia};${r.valor};${r.pago};${r.pagoEm}`)
            .join('\n');
          const result = parseCsvImport(text);
          assertInvariants(result);
          const unicas = new Set(rows.map((r) => r.competencia)).size;
          expect(result.rows).toHaveLength(unicas);
          expect(result.errors).toHaveLength(rows.length - unicas);
          for (const erro of result.errors) {
            expect(erro.motivo).toContain('duplicada');
          }
        },
      ),
      { numRuns: RUNS },
    );
  });
});
