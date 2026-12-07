import { describe, expect, it } from 'vitest';
import {
  avaliarRisco,
  calcularEncargos,
  calendarioDoAno,
  competenciaKey,
  diasAtraso,
  parseCompetenciaKey,
  proximoVencimento,
  resumirMes,
  statusDaCompetencia,
  vencimentoDaCompetencia,
} from '../dasCalc';

/** Data UTC a partir de "AAAA-MM-DD" (meia-noite UTC, como `vencimentoDaCompetencia`). */
function d(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

describe('vencimentoDaCompetencia', () => {
  it('vence no dia 20 do mês seguinte', () => {
    // Competência jan/2026 -> 20/fev/2026 (sexta-feira, não desloca).
    expect(vencimentoDaCompetencia(2026, 1)).toEqual(d('2026-02-20'));
    // Competência dez/2025 -> 20/jan/2026 (terça-feira).
    expect(vencimentoDaCompetencia(2025, 12)).toEqual(d('2026-01-20'));
  });

  it('desloca o vencimento de fim de semana para a segunda-feira', () => {
    // 20/dez/2026 cai num domingo -> segunda 21/dez/2026.
    expect(vencimentoDaCompetencia(2026, 11)).toEqual(d('2026-12-21'));
    // 20/jun/2026 cai num sábado -> segunda 22/jun/2026.
    expect(vencimentoDaCompetencia(2026, 5)).toEqual(d('2026-06-22'));
  });
});

describe('competenciaKey / parseCompetenciaKey', () => {
  it('formata e interpreta a competência', () => {
    expect(competenciaKey(2026, 1)).toBe('2026-01');
    expect(competenciaKey(2026, 11)).toBe('2026-11');
    expect(parseCompetenciaKey('2026-11')).toEqual({ ano: 2026, mes: 11 });
    expect(parseCompetenciaKey('2026-13')).toBeNull();
    expect(parseCompetenciaKey('nov/2026')).toBeNull();
    expect(parseCompetenciaKey('')).toBeNull();
  });
});

describe('diasAtraso', () => {
  it('conta os dias corridos de atraso', () => {
    expect(diasAtraso(d('2026-10-20'), d('2026-12-07'))).toBe(48);
    expect(diasAtraso(d('2026-12-21'), d('2026-12-07'))).toBe(0);
    expect(diasAtraso(d('2026-12-07'), d('2026-12-07'))).toBe(0);
  });
});

describe('calcularEncargos', () => {
  it('sem atraso não há multa nem juros', () => {
    expect(calcularEncargos(8605, 0)).toEqual({
      dasCents: 8605,
      multaCents: 0,
      jurosCents: 0,
      totalCents: 8605,
      diasAtraso: 0,
    });
  });

  it('10 dias de atraso: multa 0,33%/dia + juros pro-rata', () => {
    // Multa: 8605 * 0,0033 * 10 = 283,965 -> 284. Juros: 8605 * 1% * 10/30 = 28,68 -> 29.
    const e = calcularEncargos(8605, 10);
    expect(e.multaCents).toBe(284);
    expect(e.jurosCents).toBe(29);
    expect(e.totalCents).toBe(8605 + 284 + 29);
  });

  it('a multa tem teto de 20% do DAS', () => {
    // 100 dias: multa bruta 8605 * 0,0033 * 100 = 2839,65 > teto 1721.
    const e = calcularEncargos(8605, 100);
    expect(e.multaCents).toBe(1721);
    expect(e.multaCents).toBeLessThanOrEqual(Math.round(8605 * 0.2));
    // O teto é atingido em 61 dias (0,33% * 61 = 20,13%).
    expect(calcularEncargos(8605, 61).multaCents).toBe(1721);
    expect(calcularEncargos(8605, 60).multaCents).toBeLessThan(1721);
  });

  it('os juros continuam crescendo mesmo com a multa no teto', () => {
    const a = calcularEncargos(8605, 100);
    const b = calcularEncargos(8605, 200);
    expect(b.jurosCents).toBeGreaterThan(a.jurosCents);
    expect(b.multaCents).toBe(a.multaCents);
  });

  it('rejeita valor inválido e ignora dias negativos', () => {
    expect(() => calcularEncargos(-1, 10)).toThrow(TypeError);
    expect(() => calcularEncargos(82.5, 10)).toThrow(TypeError);
    expect(calcularEncargos(8605, -5).diasAtraso).toBe(0);
  });
});

describe('statusDaCompetencia', () => {
  it('classifica em dia, vencendo e atrasado', () => {
    expect(statusDaCompetencia(d('2026-12-21'), d('2026-12-07'))).toBe('em-dia');
    expect(statusDaCompetencia(d('2026-12-10'), d('2026-12-07'))).toBe('vencendo');
    expect(statusDaCompetencia(d('2026-10-20'), d('2026-12-07'))).toBe('atrasado');
  });
});

describe('resumirMes', () => {
  it('mês pago não tem encargos', () => {
    const r = resumirMes('2026-10', 'servicos', d('2026-11-18'), d('2026-12-07'));
    expect(r?.status).toBe('pago');
    expect(r?.encargos).toBeNull();
    expect(r?.dasCents).toBe(8605);
  });

  it('mês atrasado traz os encargos calculados', () => {
    // Competência set/2026, vencimento 20/out/2026, referência 07/dez/2026: 48 dias.
    const r = resumirMes('2026-09', 'servicos', null, d('2026-12-07'));
    expect(r?.status).toBe('atrasado');
    expect(r?.encargos?.diasAtraso).toBe(48);
    expect(r?.encargos?.multaCents).toBe(Math.round(8605 * 0.0033 * 48));
    expect(r?.encargos?.totalCents).toBeGreaterThan(8605);
  });

  it('respeita o valor informado (não o da tabela)', () => {
    const r = resumirMes('2026-09', 'servicos', null, d('2026-12-07'), undefined, 10000);
    expect(r?.dasCents).toBe(10000);
  });

  it('rejeita competência inválida', () => {
    expect(resumirMes('2026-13', 'servicos', null, d('2026-12-07'))).toBeNull();
  });
});

describe('avaliarRisco', () => {
  const ref = d('2026-12-07');
  const base = { atividade: 'servicos' as const, referencia: ref, faturamentoAnualCents: null };

  it('sem meses, o risco é zero e o nível é em-dia', () => {
    const r = avaliarRisco({ ...base, meses: [] });
    expect(r.score).toBe(0);
    expect(r.nivel).toBe('em-dia');
    expect(r.mesesAtrasados).toBe(0);
  });

  it('1 mês com 48 dias de atraso: atenção (18 + 8 = 26)', () => {
    const meses = [resumirMes('2026-09', 'servicos', null, ref)!];
    const r = avaliarRisco({ ...base, meses });
    expect(r.mesesAtrasados).toBe(1);
    expect(r.maiorAtrasoDias).toBe(48);
    expect(r.score).toBe(26);
    expect(r.nivel).toBe('atencao');
  });

  it('atraso acima de 180 dias pesa mais', () => {
    const meses = [resumirMes('2026-03', 'servicos', null, ref)!];
    const r = avaliarRisco({ ...base, meses });
    expect(r.maiorAtrasoDias).toBeGreaterThan(180);
    expect(r.score).toBe(18 + 12);
    expect(r.nivel).toBe('atencao');
  });

  it('3 meses em atraso chegam ao nível alto', () => {
    const meses = ['2026-07', '2026-08', '2026-09'].map((c) => resumirMes(c, 'servicos', null, ref)!);
    const r = avaliarRisco({ ...base, meses });
    expect(r.score).toBeGreaterThanOrEqual(50);
    expect(r.nivel).toBe('alto');
  });

  it('faturamento acima do limite soma 25; acima da tolerância, 40', () => {
    const acima = avaliarRisco({ ...base, meses: [], faturamentoAnualCents: 8_500_000 });
    expect(acima.score).toBe(25);
    const tolerancia = avaliarRisco({ ...base, meses: [], faturamentoAnualCents: 10_000_000 });
    expect(tolerancia.score).toBe(40);
    const dentro = avaliarRisco({ ...base, meses: [], faturamentoAnualCents: 8_000_000 });
    expect(dentro.score).toBe(0);
  });

  it('o score nunca passa de 100', () => {
    const meses = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'].map(
      (c) => resumirMes(c, 'servicos', null, ref)!,
    );
    const r = avaliarRisco({ ...base, meses, faturamentoAnualCents: 20_000_000 });
    expect(r.score).toBe(100);
    expect(r.nivel).toBe('critico');
  });
});

describe('proximoVencimento', () => {
  it('em 07/dez/2026, o próximo é a competência nov/2026, vencendo 21/dez', () => {
    const p = proximoVencimento('servicos', d('2026-12-07'));
    expect(p.competencia).toBe('2026-11');
    expect(p.vencimento).toEqual(d('2026-12-21'));
    expect(p.diasRestantes).toBe(14);
    expect(p.dasCents).toBe(8605);
  });

  it('depois do vencimento, avança para a próxima competência', () => {
    const p = proximoVencimento('servicos', d('2026-12-22'));
    expect(p.competencia).toBe('2026-12');
    expect(p.vencimento).toEqual(d('2027-01-20'));
  });
});

describe('calendarioDoAno', () => {
  it('gera 12 competências com vencimento e valor', () => {
    const cal = calendarioDoAno(2026, 'comercio-industria');
    expect(cal).toHaveLength(12);
    expect(cal[0]).toEqual({ competencia: '2026-01', mes: 1, vencimento: d('2026-02-20'), dasCents: 8205 });
    expect(cal[11].competencia).toBe('2026-12');
    expect(cal[11].vencimento).toEqual(d('2027-01-20'));
  });
});
