import { describe, expect, it } from 'vitest';
import { competenciaSchema, mesDasInputSchema, parseCsvImport, settingsInputSchema } from '../schemas';

describe('competenciaSchema', () => {
  it('aceita AAAA-MM válido entre 2020 e 2100', () => {
    expect(competenciaSchema.safeParse('2026-11').success).toBe(true);
    expect(competenciaSchema.safeParse('2020-01').success).toBe(true);
  });

  it('rejeita formato errado e ano fora da faixa', () => {
    expect(competenciaSchema.safeParse('11/2026').success).toBe(false);
    expect(competenciaSchema.safeParse('2026-13').success).toBe(false);
    expect(competenciaSchema.safeParse('2019-12').success).toBe(false);
    expect(competenciaSchema.safeParse('').success).toBe(false);
  });
});

describe('mesDasInputSchema', () => {
  it('aceita um mês válido, pago ou em aberto', () => {
    expect(
      mesDasInputSchema.safeParse({ competencia: '2026-11', valorCents: 8605, pago: false, pagoEm: null }).success,
    ).toBe(true);
    expect(
      mesDasInputSchema.safeParse({ competencia: '2026-10', valorCents: 8605, pago: true, pagoEm: '2026-11-18' }).success,
    ).toBe(true);
  });

  it('rejeita valor negativo, gigante ou não inteiro', () => {
    expect(
      mesDasInputSchema.safeParse({ competencia: '2026-11', valorCents: -1, pago: false, pagoEm: null }).success,
    ).toBe(false);
    expect(
      mesDasInputSchema.safeParse({ competencia: '2026-11', valorCents: 10_000_000, pago: false, pagoEm: null }).success,
    ).toBe(false);
    expect(
      mesDasInputSchema.safeParse({ competencia: '2026-11', valorCents: 86.05, pago: false, pagoEm: null }).success,
    ).toBe(false);
  });
});

describe('settingsInputSchema', () => {
  it('aceita configurações válidas e rejeita multa fora da faixa', () => {
    const base = {
      atividade: 'servicos',
      faturamentoAnualCents: 6000000,
      multaDiaria: 0.0033,
      multaTeto: 0.2,
      jurosMensal: 0.01,
      dasOverrideCents: {},
    };
    expect(settingsInputSchema.safeParse(base).success).toBe(true);
    expect(settingsInputSchema.safeParse({ ...base, multaDiaria: 0.5 }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...base, atividade: 'ltda' }).success).toBe(false);
  });
});

describe('parseCsvImport', () => {
  it('importa linhas válidas com e sem cabeçalho', () => {
    const { rows, errors } = parseCsvImport(
      'competencia;valor;pago;data_pagamento\n2026-09;86,05;não;\n2026-10;86,05;sim;2026-11-18\n',
    );
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ competencia: '2026-09', valorCents: 8605, pago: false, pagoEm: null });
    expect(rows[1]).toEqual({ competencia: '2026-10', valorCents: 8605, pago: true, pagoEm: '2026-11-18' });
  });

  it('linhas inválidas viram erro e não quebram a importação', () => {
    const { rows, errors } = parseCsvImport('2026-13;86,05;não;\n2026-11;86,05;não;\nlixo\n');
    expect(rows).toHaveLength(1);
    expect(rows[0].competencia).toBe('2026-11');
    expect(errors).toHaveLength(2);
    expect(errors[0].linha).toBe(1);
  });

  it('ignora linhas vazias', () => {
    const { rows, errors } = parseCsvImport('\n2026-11;86,05;não;\n\n');
    expect(rows).toHaveLength(1);
    expect(errors).toEqual([]);
  });
});
