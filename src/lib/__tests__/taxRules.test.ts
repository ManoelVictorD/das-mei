import { describe, expect, it } from 'vitest';
import {
  DAS_TABLES,
  FATURAMENTO_LIMITES,
  MULTA_JUROS_PADRAO,
  dasMensalCents,
  dasTableForYear,
  faturamentoLimiteForYear,
} from '../taxRules';

describe('DAS — valores oficiais 2026 (salário mínimo R$ 1.621, Decreto 12.797/2025)', () => {
  it('comércio/indústria R$ 82,05 · serviços R$ 86,05 · comércio e serviços R$ 87,05', () => {
    expect(dasMensalCents('comercio-industria', 2026)).toBe(8205);
    expect(dasMensalCents('servicos', 2026)).toBe(8605);
    expect(dasMensalCents('comercio-servicos', 2026)).toBe(8705);
  });

  it('caminhoneiro 2026: R$ 195,52 (12% do salário mínimo + ISS, municipal)', () => {
    expect(dasMensalCents('caminhoneiro', 2026)).toBe(19552);
  });

  it('valores 2025 (salário mínimo R$ 1.518)', () => {
    expect(dasMensalCents('comercio-industria', 2025)).toBe(7690);
    expect(dasMensalCents('servicos', 2025)).toBe(8090);
    expect(dasMensalCents('comercio-servicos', 2025)).toBe(8190);
  });

  it('ano sem tabela usa a tabela mais recente anterior', () => {
    expect(dasTableForYear(2027).ano).toBe(2026);
    expect(dasTableForYear(2024).ano).toBe(2025);
  });

  it('toda tabela tem fonte registrada', () => {
    for (const t of DAS_TABLES) {
      expect(t.fonte.length).toBeGreaterThan(20);
    }
  });
});

describe('multa e juros — parâmetros oficiais', () => {
  it('multa de 0,33% ao dia, teto de 20%, juros de 1% ao mês', () => {
    expect(MULTA_JUROS_PADRAO.multaDiaria).toBe(0.0033);
    expect(MULTA_JUROS_PADRAO.multaTeto).toBe(0.2);
    expect(MULTA_JUROS_PADRAO.jurosMensal).toBe(0.01);
  });
});

describe('limite de faturamento do MEI', () => {
  it('2026: R$ 81.000, tolerância de 20% (R$ 97.200)', () => {
    const l = faturamentoLimiteForYear(2026);
    expect(l.limiteCents).toBe(8_100_000);
    expect(l.toleranciaCents).toBe(9_720_000);
  });

  it('2027: R$ 110.000 (LC 238/2026)', () => {
    expect(faturamentoLimiteForYear(2027).limiteCents).toBe(11_000_000);
    expect(FATURAMENTO_LIMITES.length).toBeGreaterThanOrEqual(3);
  });
});
