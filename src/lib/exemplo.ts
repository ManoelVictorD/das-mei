/**
 * exemplo.ts — seed de exemplo RELATIVO ao mês corrente (14/12).
 * Função pura (sem IndexedDB) para ser testável; db.ts persiste.
 */
import { dasMensalCents } from './taxRules';

export interface MesExemplo {
  competencia: string;
  valorCents: number;
  pago: 0 | 1;
  pagoEm: string | null;
  createdAt: number;
  updatedAt: number;
}

export function gerarExemplo(agora: Date): MesExemplo[] {
  const now = agora.getTime();
  const competenciaDe = (deslocamento: number): { chave: string; ano: number } => {
    const d = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + deslocamento, 1));
    const chave = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    return { chave, ano: d.getUTCFullYear() };
  };
  const atraso = competenciaDe(-2);
  const pago = competenciaDe(-1);
  const corrente = competenciaDe(0);
  const pagoEm = `${corrente.chave}-18`;
  const registro = (
    c: { chave: string; ano: number },
    pagoFlag: 0 | 1,
    pagoEmValor: string | null,
  ): MesExemplo => ({
    competencia: c.chave,
    valorCents: dasMensalCents('servicos', c.ano),
    pago: pagoFlag,
    pagoEm: pagoEmValor,
    createdAt: now,
    updatedAt: now,
  });
  return [
    registro(atraso, 0, null),
    registro(pago, 1, pagoEm),
    registro(corrente, 0, null),
  ];
}

