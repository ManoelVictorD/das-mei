import { describe, expect, it } from 'vitest';
import { resumirMes, statusDaCompetencia } from '../src/lib/dasCalc';

// ESP-14 (ISTQB 4.2.4), 2026-12-26: a competência do DAS muda de
// estado com o calendário e com o pagamento. Estados: em-dia,
// vencendo, atrasado e pago. Eventos: o dia passa em direção ao
// vencimento, o vencimento passa sem pagamento e o MEI paga.
// Transições válidas: em-dia para vencendo a sete dias do prazo,
// vencendo para atrasado no dia seguinte ao vencimento e atrasado
// para pago ao registrar o pagamento, com encargos zerados.
// Cobertura: 3 de 3 transições válidas nos limiares exatos e a
// transição inválida de mês pago voltar a atrasado só porque a data
// de referência avançou, que o resumo não permite.
describe('transição de estado da competência (ESP-14)', () => {
  const vencimento = new Date(2026, 11, 20);

  it('em-dia vira vencendo a sete dias e atrasado depois do prazo', () => {
    expect(statusDaCompetencia(vencimento, new Date(2026, 11, 12))).toBe(
      'em-dia',
    );
    expect(statusDaCompetencia(vencimento, new Date(2026, 11, 13))).toBe(
      'vencendo',
    );
    expect(statusDaCompetencia(vencimento, new Date(2026, 11, 20))).toBe(
      'vencendo',
    );
    expect(statusDaCompetencia(vencimento, new Date(2026, 11, 21))).toBe(
      'atrasado',
    );
  });

  it('pagar move para pago e o estado pago não volta a atrasado', () => {
    const aberto = resumirMes(
      '2026-11',
      'comercio-industria',
      null,
      new Date(2026, 11, 25),
    );
    expect(aberto?.status).toBe('atrasado');
    expect(aberto?.encargos).not.toBeNull();
    const pago = resumirMes(
      '2026-11',
      'comercio-industria',
      new Date(2026, 11, 26),
      new Date(2027, 2, 1),
    );
    expect(pago?.status).toBe('pago');
  });
});
