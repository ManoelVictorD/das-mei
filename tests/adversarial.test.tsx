/// <reference types="vite/client" />
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MonthsTable } from '../src/components/MonthsTable';
import {
  calcularEncargos,
  resumirMes,
  type MesResumo,
} from '../src/lib/dasCalc';
import { formatCompetencia, formatCompetenciaLongo, parseDataIso } from '../src/lib/format';
import { formatBRL, parseBRLToCents } from '../src/lib/money';
import {
  competenciaSchema,
  mesDasInputSchema,
  parseCsvImport,
  settingsInputSchema,
} from '../src/lib/schemas';

/**
 * Teste adversário (A21) — tenta QUEBRAR o app: entradas malformadas,
 * gigantes, hostis e absurdas em cada ponto de entrada (formulário, CSV,
 * configurações, cálculo e exibição). Cada vetor tem o resultado esperado
 * (bloqueado ou tratado sem crash) e o relatório fica em
 * docs/adversarial-test.md.
 *
 * O app é 100% local (sem servidor, sem conta, sem CNPJ/CPF coletado), então
 * não há SSRF, SQL injection nem autenticação para atacar: os vetores miram
 * o que existe de verdade aqui — validação de entrada, cálculo em centavos,
 * importação de CSV e renderização no navegador.
 */

const SETTINGS_VALIDAS = {
  atividade: 'servicos',
  faturamentoAnualCents: 6_000_000,
  multaDiaria: 0.0033,
  multaTeto: 0.2,
  jurosMensal: 0.01,
  dasOverrideCents: {},
} as const;

describe('Adversário — competência malformada (schemas)', () => {
  it('vetor 1: competência fora do formato é rejeitada', () => {
    for (const v of [
      '2026-13',
      '2026-00',
      'nov/2026',
      '2026-1',
      '2026-11-01',
      '26-11',
      '',
      '   ',
      '2026-11 ',
    ]) {
      // '2026-11 ' passa porque o schema faz trim antes de validar — é o
      // comportamento esperado, não uma brecha.
      if (v === '2026-11 ') {
        expect(competenciaSchema.safeParse(v).success, v).toBe(true);
      } else {
        expect(competenciaSchema.safeParse(v).success, v).toBe(false);
      }
    }
  });

  it('vetor 2: competência gigante, com unicode e byte nulo, não quebra nada', () => {
    const inicio = Date.now();
    for (const v of [
      '2026-11'.padEnd(100_000, '9'),
      '2026-11\u0000; DROP TABLE meses; --',
      '２�０２６-１１',
      '2026-11\n2026-12',
      '2026-11\r\n2026-12',
    ]) {
      expect(competenciaSchema.safeParse(v).success, JSON.stringify(v.slice(0, 20))).toBe(false);
    }
    expect(Date.now() - inicio).toBeLessThan(2000);
  });

  it('vetor 3: ano fora da faixa 2020–2100 é rejeitado', () => {
    expect(competenciaSchema.safeParse('2019-12').success).toBe(false);
    expect(competenciaSchema.safeParse('2101-01').success).toBe(false);
    expect(competenciaSchema.safeParse('2020-01').success).toBe(true);
    expect(competenciaSchema.safeParse('2100-12').success).toBe(true);
  });
});

describe('Adversário — valores absurdos (schemas)', () => {
  it('vetor 4: valor negativo, gigante, fracionado ou não numérico é rejeitado', () => {
    const base = { competencia: '2026-11', pago: false, pagoEm: null };
    for (const valorCents of [-1, -100, 10_000_000, 86.05, Number.NaN, Infinity, -Infinity, 1e21]) {
      expect(mesDasInputSchema.safeParse({ ...base, valorCents }).success, String(valorCents)).toBe(false);
    }
    // String no lugar de número também é rejeitada (nunca há coerção).
    expect(
      mesDasInputSchema.safeParse({ ...base, valorCents: '8605' }).success,
    ).toBe(false);
    expect(mesDasInputSchema.safeParse({ ...base, valorCents: 8605 }).success).toBe(true);
  });

  it('vetor 5: configurações fora da faixa são rejeitadas', () => {
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, multaDiaria: 0.5 }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, multaDiaria: Number.NaN }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, multaTeto: 2 }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, jurosMensal: -0.01 }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, jurosMensal: 0.21 }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, faturamentoAnualCents: 1e21 }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, atividade: 'ltda' }).success).toBe(false);
    expect(settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, atividade: "servicos'; DROP TABLE--" }).success).toBe(false);
    expect(settingsInputSchema.safeParse(SETTINGS_VALIDAS).success).toBe(true);
  });

  it('vetor 6: chave __proto__ em dasOverrideCents não polui o protótipo', () => {
    const malicioso = JSON.parse('{"__proto__": {"polluted": true}, "2026": 8205}');
    const parsed = settingsInputSchema.safeParse({ ...SETTINGS_VALIDAS, dasOverrideCents: malicioso });
    expect(parsed.success).toBe(true);
    // O Zod descarta a chave __proto__; nada vaza para Object.prototype.
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.keys(parsed.data?.dasOverrideCents ?? {})).toEqual(['2026']);
  });
});

describe('Adversário — dinheiro (parseBRLToCents / formatBRL)', () => {
  it('vetor 7: texto hostil no campo de valor vira null (nunca número)', () => {
    for (const v of [
      '<script>alert(1)</script>',
      '86,05; DROP TABLE meses',
      'R$ 86,05 --',
      '0x10',
      '1e5',
      'NaN',
      'Infinity',
      '86,05\n86,06',
      'R$ 86,05\u0000',
    ]) {
      expect(parseBRLToCents(v), JSON.stringify(v)).toBeNull();
    }
  });

  it('vetor 8: valor com dígitos demais não vira inteiro fora da faixa segura', () => {
    // Antes da correção, "999999999999999999999" virava 1e+23 centavos —
    // fora da faixa segura de inteiro do JavaScript. Ver
    // docs/adversarial-test.md (correção 1).
    expect(parseBRLToCents('999999999999999999999')).toBeNull();
    expect(parseBRLToCents('99999999999999999999,99')).toBeNull();
    expect(parseBRLToCents('10000000,00')).toBeNull();
    // O teto aceito é o faturamento máximo do app: R$ 9.999.999,99.
    expect(parseBRLToCents('9999999,99')).toBe(999_999_999);
    expect(parseBRLToCents('81.000,00')).toBe(8_100_000);
  });

  it('vetor 9: formatBRL recusa NaN, Infinity e fração (nunca formata lixo)', () => {
    expect(() => formatBRL(Number.NaN)).toThrow(TypeError);
    expect(() => formatBRL(Infinity)).toThrow(TypeError);
    expect(() => formatBRL(-Infinity)).toThrow(TypeError);
    expect(() => formatBRL(82.05)).toThrow(TypeError);
    expect(formatBRL(0)).toBe('R$ 0,00');
  });
});

describe('Adversário — cálculo (dasCalc)', () => {
  it('vetor 10: dias de atraso NaN ou infinito explodem cedo (TypeError), sem NaN na tela', () => {
    // Antes da correção, dias = NaN devolvia multa/juros/total = NaN — e
    // formatBRL(NaN) quebra a renderização. Ver docs/adversarial-test.md
    // (correção 2).
    expect(() => calcularEncargos(8205, Number.NaN)).toThrow(TypeError);
    expect(() => calcularEncargos(8205, Infinity)).toThrow(TypeError);
    expect(() => calcularEncargos(8205, -Infinity)).toThrow(TypeError);
  });

  it('vetor 11: dias negativos viram 0; dias absurdos respeitam o teto da multa', () => {
    expect(calcularEncargos(8205, -5)).toEqual({
      dasCents: 8205,
      multaCents: 0,
      jurosCents: 0,
      totalCents: 8205,
      diasAtraso: 0,
    });
    // 1 bilhão de dias: a multa trava no teto de 20% (R$ 16,41); os juros
    // crescem, mas continuam finitos e inteiros.
    const e = calcularEncargos(8205, 1_000_000_000);
    expect(e.multaCents).toBe(1641);
    expect(Number.isFinite(e.jurosCents)).toBe(true);
    expect(Number.isInteger(e.totalCents)).toBe(true);
  });

  it('vetor 12: resumirMes com competência inválida devolve null (não quebra)', () => {
    expect(resumirMes('2026-13', 'servicos', null, new Date('2026-12-07T00:00:00Z'))).toBeNull();
    expect(resumirMes('lixo', 'servicos', null, new Date('2026-12-07T00:00:00Z'))).toBeNull();
    expect(resumirMes('', 'servicos', null, new Date('2026-12-07T00:00:00Z'))).toBeNull();
    expect(resumirMes('2026-11', 'servicos', null, new Date('2026-12-07T00:00:00Z'))).not.toBeNull();
  });
});

describe('Adversário — datas e formatação', () => {
  it('vetor 13: data impossível ou malformada é rejeitada', () => {
    expect(parseDataIso('2026-02-30')).toBeNull();
    expect(parseDataIso('2026-13-01')).toBeNull();
    expect(parseDataIso('2026-00-10')).toBeNull();
    expect(parseDataIso('07/12/2026')).toBeNull();
    expect(parseDataIso('2026-12-07T00:00:00Z')).toBeNull();
    expect(parseDataIso('2026-12-07')).not.toBeNull();
  });

  it('vetor 14: formatação de competência inválida devolve o texto (não quebra)', () => {
    expect(formatCompetencia('<script>alert(1)</script>')).toBe('<script>alert(1)</script>');
    expect(formatCompetenciaLongo('2026-13')).toBe('2026-13');
    expect(formatCompetencia('')).toBe('');
  });
});

describe('Adversário — importação de CSV (parseCsvImport)', () => {
  it('vetor 15: injeção e texto hostil nas linhas viram erro, sem executar nada', () => {
    const { rows, errors } = parseCsvImport(
      [
        '2026-11;<script>alert(1)</script>;não;',
        "2026-10;86,05;sim;2026-11-18'; DROP TABLE meses; --",
        "2026-09;86,05;não;32/13/2026",
        '2026-08;86,05;não;',
      ].join('\n'),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].competencia).toBe('2026-08');
    expect(errors).toHaveLength(3);
  });

  it('vetor 16: valor em hexadecimal, notação científica e 3 casas decimais é rejeitado', () => {
    // Antes da correção, o CSV usava Number() direto: "0x10" valia R$ 16,00
    // e "1e5" valia R$ 100.000,00 — formatos que o formulário rejeita. Ver
    // docs/adversarial-test.md (correção 3).
    const { rows, errors } = parseCsvImport(
      ['2026-11;0x10;não;', '2026-10;1e5;não;', '2026-09;86,055;não;', '2026-08;;não;'].join('\n'),
    );
    expect(rows).toHaveLength(0);
    expect(errors).toHaveLength(4);
  });

  it('vetor 17: CSV com 10.000 linhas é processado sem travar', () => {
    const inicio = Date.now();
    const linhas = Array.from({ length: 10_000 }, (_, i) => {
      const mes = String((i % 12) + 1).padStart(2, '0');
      return `202${i % 10}-${mes};86,05;não;`;
    });
    const { rows, errors } = parseCsvImport(linhas.join('\n'));
    expect(rows.length).toBeGreaterThan(0);
    // 14/12: competência repetida no arquivo é erro listado (duplicata),
    // não sobrescrita silenciosa — as 10 mil linhas têm só 120 competências.
    expect(errors.length).toBe(10_000 - rows.length);
    expect(errors[0].motivo).toContain('duplicada');
    expect(Date.now() - inicio).toBeLessThan(5000);
  });

  it('vetor 18: linha de 100 mil caracteres vira erro listado, sem crash', () => {
    const inicio = Date.now();
    const { rows, errors } = parseCsvImport(`2026-11;${'9'.repeat(100_000)};não;\n2026-10;86,05;não;`);
    expect(rows).toHaveLength(1);
    expect(rows[0].competencia).toBe('2026-10');
    expect(errors).toHaveLength(1);
    expect(Date.now() - inicio).toBeLessThan(2000);
  });

  it('vetor 19: cabeçalho falso no meio e linha sem campos não quebram a importação', () => {
    const { rows, errors } = parseCsvImport(
      '2026-11;86,05;não;\ncompetencia;valor;pago\nlixo\n2026-10;86,05;sim;2026-11-18\n',
    );
    expect(rows).toHaveLength(2);
    expect(errors).toHaveLength(2);
  });
});

describe('Adversário — XSS na exibição (React escapa; nada é interpretado)', () => {
  it('vetor 20: payload de XSS na competência aparece como texto, nunca como HTML', () => {
    const payload = '<img src=x onerror=alert(1)>';
    const mes: MesResumo = {
      competencia: payload,
      ano: 2026,
      mes: 11,
      vencimento: new Date('2026-12-20T00:00:00Z'),
      dasCents: 8605,
      status: 'atrasado',
      pagoEm: null,
      encargos: {
        dasCents: 8605,
        multaCents: 100,
        jurosCents: 50,
        totalCents: 8755,
        diasAtraso: 3,
      },
    };
    const { container } = render(
      <MonthsTable meses={[mes]} onMarcarPago={() => {}} onDesfazerPago={() => {}} onExcluir={() => {}} />,
    );
    // Nenhum <img> (nem <script>) é criado: o payload vira texto.
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain(payload);
  });

  it('vetor 21: o código não usa dangerouslySetInnerHTML nem innerHTML', async () => {
    // Verificação por leitura dos fontes do app (a renderização do vetor 20
    // prova o comportamento; este vetor prova que não há rota de escape).
    const modulos = import.meta.glob('../src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
    for (const [caminho, conteudo] of Object.entries(modulos)) {
      expect(String(conteudo), caminho).not.toMatch(/dangerouslySetInnerHTML|innerHTML|\beval\s*\(/);
    }
  });
});
