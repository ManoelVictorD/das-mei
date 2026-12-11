import { describe, expect, it } from 'vitest';
import { formatBRL, parseBRLToCents } from '../money';

describe('formatBRL', () => {
  it('formata centavos como moeda brasileira', () => {
    expect(formatBRL(8205)).toBe('R$ 82,05');
    expect(formatBRL(8605)).toBe('R$ 86,05');
    expect(formatBRL(0)).toBe('R$ 0,00');
    expect(formatBRL(8_100_000)).toBe('R$ 81.000,00');
  });

  it('rejeita valor não inteiro', () => {
    expect(() => formatBRL(82.05)).toThrow(TypeError);
  });
});

describe('parseBRLToCents', () => {
  it('converte texto brasileiro em centavos', () => {
    expect(parseBRLToCents('86,05')).toBe(8605);
    expect(parseBRLToCents('R$ 82,05')).toBe(8205);
    expect(parseBRLToCents('1.234,56')).toBe(123456);
    expect(parseBRLToCents('82.05')).toBe(8205);
    expect(parseBRLToCents('0')).toBe(0);
  });

  it('rejeita texto inválido', () => {
    expect(parseBRLToCents('')).toBeNull();
    expect(parseBRLToCents('abc')).toBeNull();
    expect(parseBRLToCents('-10,00')).toBeNull();
    expect(parseBRLToCents('10,123')).toBeNull();
    expect(parseBRLToCents('10,00; DROP TABLE')).toBeNull();
  });

  it('rejeita agrupamento de milhar malformado (auditoria 11/12, pass 3)', () => {
    // "1.2.3,45" não é R$ 123,45: os grupos de milhar têm que ter 3 dígitos.
    expect(parseBRLToCents('1.2.3,45')).toBeNull();
    expect(parseBRLToCents('1.2345,67')).toBeNull();
    expect(parseBRLToCents('1234,56')).toBe(123456);
  });

  it('aceita agrupamento de milhar bem formado', () => {
    expect(parseBRLToCents('12.345,67')).toBe(1234567);
    expect(parseBRLToCents('1.234.567,89')).toBe(123456789);
  });
});
