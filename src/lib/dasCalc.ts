/**
 * dasCalc.ts — todo o cálculo do DAS do MEI como funções puras e testáveis.
 *
 * Regras implementadas (ver `taxRules.ts` para fontes e versão):
 * - O DAS vence no dia 20 do mês seguinte à competência; se o dia 20 cair
 *   num sábado ou domingo, o vencimento vai para o próximo dia útil
 *   (segunda-feira). Feriados NÃO são considerados — o app avisa isso.
 * - Multa de mora: 0,33% ao dia de atraso, limitada a 20% do valor do DAS.
 * - Juros de mora: APROXIMAÇÃO de 1% ao mês, pro-rata por dia. A regra
 *   oficial usa a Selic acumulada + 1% no mês do pagamento; o valor exato
 *   só sai no Portal do Simples Nacional (PGMEI). O app avisa isso em tela.
 * - Risco de exclusão do Simples Nacional: por tempo de atraso, por valor
 *   em aberto e por faturamento acima do limite anual do MEI.
 *
 * Tudo em centavos inteiros. Nenhuma função toca em rede, banco ou DOM.
 */

import {
  DASN_DIA,
  DASN_MES,
  DIA_VENCIMENTO,
  MULTA_JUROS_PADRAO,
  dasMensalCents,
  faturamentoLimiteForYear,
  type Atividade,
  type MultaJurosParams,
} from './taxRules';

/** Competência no formato "AAAA-MM" (ex.: "2026-01"). */
export function competenciaKey(ano: number, mes: number): string {
  return `${ano}-${String(mes).padStart(2, '0')}`;
}

export function parseCompetenciaKey(key: string): { ano: number; mes: number } | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (!m) return null;
  return { ano: Number(m[1]), mes: Number(m[2]) };
}

/** Número de dias desde a época Unix (UTC) — comparação de datas sem fuso. */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
}

export function dateFromDayNumber(n: number): Date {
  return new Date(n * 86_400_000);
}

/** Dia da semana (0 = domingo … 6 = sábado) de um dia UTC. */
function weekdayUTC(n: number): number {
  return dateFromDayNumber(n).getUTCDay();
}

/**
 * Vencimento do DAS da competência (ano, mês): dia 20 do mês seguinte.
 * Se cair em sábado, vai para segunda (+2); se cair em domingo, vai para
 * segunda (+1). Feriados não são considerados (limitação documentada).
 */
export function vencimentoDaCompetencia(ano: number, mes: number): Date {
  const nextMes = mes === 12 ? 1 : mes + 1;
  const nextAno = mes === 12 ? ano + 1 : ano;
  let n = Math.floor(Date.UTC(nextAno, nextMes - 1, DIA_VENCIMENTO) / 86_400_000);
  const wd = weekdayUTC(n);
  if (wd === 6) n += 2;
  if (wd === 0) n += 1;
  return dateFromDayNumber(n);
}

/** Dias de atraso entre o vencimento e a data de referência (0 se em dia). */
export function diasAtraso(vencimento: Date, referencia: Date): number {
  return Math.max(0, dayNumber(referencia) - dayNumber(vencimento));
}

export interface Encargos {
  /** Valor original do DAS, em centavos. */
  dasCents: number;
  /** Multa de mora em centavos (0,33%/dia, teto de 20%). */
  multaCents: number;
  /** Juros de mora em centavos (aproximação: 1% ao mês, pro-rata). */
  jurosCents: number;
  /** Total a pagar (DAS + multa + juros), em centavos. */
  totalCents: number;
  /** Dias de atraso considerados no cálculo. */
  diasAtraso: number;
}

/**
 * Calcula multa e juros de um DAS em atraso. Todo arredondamento é para o
 * centavo inteiro mais próximo, no fim de cada parcela.
 */
export function calcularEncargos(
  dasCents: number,
  dias: number,
  params: MultaJurosParams = MULTA_JUROS_PADRAO,
): Encargos {
  if (!Number.isInteger(dasCents) || dasCents < 0) {
    throw new TypeError('calcularEncargos espera dasCents inteiro e não negativo');
  }
  if (!Number.isFinite(dias)) {
    // Sem este guarda, dias = NaN ou Infinity contaminava o resultado com
    // NaN/Infinity — e formatBRL(NaN) quebra a tela. Ver
    // docs/adversarial-test.md (vetor 9).
    throw new TypeError('calcularEncargos espera dias finito');
  }
  const diasValidos = Math.max(0, Math.floor(dias));
  const multaBruta = dasCents * params.multaDiaria * diasValidos;
  const multaTeto = dasCents * params.multaTeto;
  const multaCents = Math.round(Math.min(multaBruta, multaTeto));
  // Juros: 1% ao mês, pro-rata por dia (mês de 30 dias).
  const jurosCents = Math.round(dasCents * params.jurosMensal * (diasValidos / 30));
  return {
    dasCents,
    multaCents,
    jurosCents,
    totalCents: dasCents + multaCents + jurosCents,
    diasAtraso: diasValidos,
  };
}

export type StatusMes = 'pago' | 'em-dia' | 'vencendo' | 'atrasado';

/** Status de uma competência em aberto na data de referência. */
export function statusDaCompetencia(vencimento: Date, referencia: Date): 'em-dia' | 'vencendo' | 'atrasado' {
  const dias = dayNumber(vencimento) - dayNumber(referencia);
  if (dias < 0) return 'atrasado';
  if (dias <= 7) return 'vencendo';
  return 'em-dia';
}

export interface MesResumo {
  competencia: string;
  ano: number;
  mes: number;
  vencimento: Date;
  dasCents: number;
  status: StatusMes;
  pagoEm: Date | null;
  encargos: Encargos | null;
}

/**
 * Monta o resumo de uma competência a partir do registro local.
 * `pagoEm` null = em aberto; preenchido = pago (encargos zerados).
 */
export function resumirMes(
  competencia: string,
  atividade: Atividade,
  pagoEm: Date | null,
  referencia: Date,
  params: MultaJurosParams = MULTA_JUROS_PADRAO,
  valorCents?: number,
): MesResumo | null {
  const parsed = parseCompetenciaKey(competencia);
  if (!parsed) return null;
  const { ano, mes } = parsed;
  const dasCents = valorCents ?? dasMensalCents(atividade, ano);
  const vencimento = vencimentoDaCompetencia(ano, mes);
  if (pagoEm) {
    return { competencia, ano, mes, vencimento, dasCents, status: 'pago', pagoEm, encargos: null };
  }
  const status = statusDaCompetencia(vencimento, referencia);
  const dias = diasAtraso(vencimento, referencia);
  return {
    competencia,
    ano,
    mes,
    vencimento,
    dasCents,
    status,
    pagoEm: null,
    encargos: dias > 0 ? calcularEncargos(dasCents, dias, params) : null,
  };
}

export type NivelRisco = 'em-dia' | 'atencao' | 'alto' | 'critico';

export const NIVEL_RISCO_LABEL: Record<NivelRisco, string> = {
  'em-dia': 'Em dia',
  atencao: 'Atenção',
  alto: 'Risco alto',
  critico: 'Risco crítico',
};

export const NIVEL_RISCO_DESCRICAO: Record<NivelRisco, string> = {
  'em-dia': 'Nenhum DAS em atraso. Continue pagando até o dia 20 de cada mês.',
  atencao: 'Há DAS em atraso há pouco tempo. Regularize agora, antes da multa crescer.',
  alto: 'Atraso prolongado ou dívida relevante. A exclusão do Simples Nacional passa a ser um risco real.',
  critico: 'Situação crítica: atraso longo, dívida alta ou faturamento acima do limite. Regularize com urgência.',
};

export interface AvaliacaoRisco {
  score: number;
  nivel: NivelRisco;
  motivos: string[];
  mesesAtrasados: number;
  maiorAtrasoDias: number;
  totalEmAbertoCents: number;
  totalEncargosCents: number;
}

/**
 * Avalia o risco de exclusão do Simples Nacional. O score (0–100) soma:
 * +18 por mês em atraso (até 54) · atraso mais antigo > 30/90/180 dias
 * (+8/+10/+12) · dívida acima de 3× o DAS mensal (+8) · faturamento acima
 * do limite anual (+25) ou acima da tolerância de 20% (+40).
 * É um ALERTA educativo, não uma decisão da Receita Federal.
 */
export function avaliarRisco(input: {
  meses: MesResumo[];
  faturamentoAnualCents: number | null;
  atividade: Atividade;
  referencia: Date;
}): AvaliacaoRisco {
  const atrasados = input.meses.filter((m) => m.status === 'atrasado');
  const mesesAtrasados = atrasados.length;
  const maiorAtrasoDias = atrasados.reduce(
    (max, m) => Math.max(max, diasAtraso(m.vencimento, input.referencia)),
    0,
  );
  const totalEmAbertoCents = input.meses
    .filter((m) => m.status !== 'pago')
    .reduce((s, m) => s + (m.encargos?.totalCents ?? m.dasCents), 0);
  const totalEncargosCents = atrasados.reduce((s, m) => s + (m.encargos?.multaCents ?? 0) + (m.encargos?.jurosCents ?? 0), 0);

  let score = 0;
  const motivos: string[] = [];

  if (mesesAtrasados > 0) {
    score += Math.min(54, mesesAtrasados * 18);
    motivos.push(
      mesesAtrasados === 1
        ? '1 mês de DAS em atraso.'
        : `${mesesAtrasados} meses de DAS em atraso.`,
    );
  }
  if (maiorAtrasoDias > 180) {
    score += 12;
    motivos.push(`O atraso mais antigo passa de 180 dias (${maiorAtrasoDias} dias).`);
  } else if (maiorAtrasoDias > 90) {
    score += 10;
    motivos.push(`O atraso mais antigo passa de 90 dias (${maiorAtrasoDias} dias).`);
  } else if (maiorAtrasoDias > 30) {
    score += 8;
    motivos.push(`O atraso mais antigo passa de 30 dias (${maiorAtrasoDias} dias).`);
  }

  const dasMensal = dasMensalCents(input.atividade, input.referencia.getUTCFullYear());
  if (totalEmAbertoCents > dasMensal * 3 && mesesAtrasados > 0) {
    score += 8;
    motivos.push('A dívida em aberto passa de 3 vezes o valor de um DAS mensal.');
  }

  if (input.faturamentoAnualCents !== null) {
    const limite = faturamentoLimiteForYear(input.referencia.getUTCFullYear());
    if (input.faturamentoAnualCents > limite.toleranciaCents) {
      score += 40;
      motivos.push(
        `Faturamento anual acima da tolerância de 20% do limite do MEI (${formatLimite(limite.toleranciaCents)}). Acima desse valor, o desenquadramento do MEI é obrigatório.`,
      );
    } else if (input.faturamentoAnualCents > limite.limiteCents) {
      score += 25;
      motivos.push(
        `Faturamento anual acima do limite do MEI (${formatLimite(limite.limiteCents)}). É preciso recolher a diferença e avaliar o desenquadramento.`,
      );
    }
  }

  score = Math.min(100, score);
  const nivel: NivelRisco =
    score >= 75 ? 'critico' : score >= 50 ? 'alto' : score >= 25 ? 'atencao' : 'em-dia';
  if (motivos.length === 0) motivos.push('Nenhum DAS em atraso e faturamento dentro do limite informado.');
  return { score, nivel, motivos, mesesAtrasados, maiorAtrasoDias, totalEmAbertoCents, totalEncargosCents };
}

function formatLimite(cents: number): string {
  return new Intl.NumberFormat('pt-BR', { currency: 'BRL', style: 'currency' }).format(cents / 100);
}

export interface ProximoVencimento {
  competencia: string;
  vencimento: Date;
  dasCents: number;
  diasRestantes: number;
}

/**
 * O próximo vencimento a partir da data de referência: a competência do mês
 * anterior (o DAS sempre se refere ao mês anterior ao vencimento).
 */
export function proximoVencimento(atividade: Atividade, referencia: Date): ProximoVencimento {
  const anoRef = referencia.getUTCFullYear();
  const mesRef = referencia.getUTCMonth() + 1;
  // Competência do mês anterior à referência.
  let ano = mesRef === 1 ? anoRef - 1 : anoRef;
  let mes = mesRef === 1 ? 12 : mesRef - 1;
  let venc = vencimentoDaCompetencia(ano, mes);
  // Se o vencimento dessa competência já passou, avançar uma competência.
  if (dayNumber(venc) < dayNumber(referencia)) {
    mes = mes === 12 ? 1 : mes + 1;
    ano = mes === 1 ? ano + 1 : ano;
    venc = vencimentoDaCompetencia(ano, mes);
  }
  return {
    competencia: competenciaKey(ano, mes),
    vencimento: venc,
    dasCents: dasMensalCents(atividade, ano),
    diasRestantes: dayNumber(venc) - dayNumber(referencia),
  };
}

/** Gera as 12 competências de um ano, com vencimento e DAS mensal. */
export function calendarioDoAno(ano: number, atividade: Atividade): { competencia: string; mes: number; vencimento: Date; dasCents: number }[] {
  return Array.from({ length: 12 }, (_, i) => {
    const mes = i + 1;
    return {
      competencia: competenciaKey(ano, mes),
      mes,
      vencimento: vencimentoDaCompetencia(ano, mes),
      dasCents: dasMensalCents(atividade, ano),
    };
  });
}

/** Data limite da DASN do ano de referência (31 de maio). */
export function prazoDasn(anoReferencia: number): Date {
  return new Date(Date.UTC(anoReferencia, DASN_MES - 1, DASN_DIA));
}
