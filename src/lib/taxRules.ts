/**
 * taxRules.ts — as regras do DAS do MEI como DADOS VERSIONADOS, nunca como
 * número fixo espalhado no código.
 *
 * Toda regra aqui tem fonte e data de verificação. Quando a Receita Federal
 * mudar um valor, muda-se este arquivo (e a versão abaixo) — o cálculo não
 * muda. Os valores também são editáveis dentro do app (Configurações), para
 * o MEI corrigir sem esperar uma nova versão.
 *
 * Fontes (verificadas em 2026-12-07):
 * - Valores do DAS 2026 e salário mínimo R$ 1.621,00 (Decreto 12.797/2025):
 *   Receita Federal via Nubank, Serasa, Mercado Pago, Nith e Contmatic.
 * - Vencimento todo dia 20 do mês seguinte à competência: Receita Federal
 *   via Nith, eGestor e Lucavero.
 * - Multa de mora de 0,33% ao dia, limitada a 20%, mais juros (Selic
 *   acumulada + 1% no mês do pagamento): regra geral da multa de mora
 *   federal (Lei 9.430/1996, art. 61), aplicada ao DAS em atraso.
 * - Limite de faturamento R$ 81.000/ano em 2026, com tolerância de 20%
 *   (R$ 97.200): Lei Complementar 123/2006. A LC 238/2026 eleva o limite
 *   para R$ 110.000 em 2027 e R$ 140.000 a partir de 2028.
 */

export const TAX_RULES_VERSION = '2026.1';
export const TAX_RULES_VERIFIED_AT = '2026-12-07';

export type Atividade = 'comercio-industria' | 'servicos' | 'comercio-servicos' | 'caminhoneiro';

export const ATIVIDADE_LABELS: Record<Atividade, string> = {
  'comercio-industria': 'Comércio ou indústria',
  servicos: 'Prestação de serviços',
  'comercio-servicos': 'Comércio e serviços',
  caminhoneiro: 'MEI Caminhoneiro',
};

export const ATIVIDADE_DESCRICAO: Record<Atividade, string> = {
  'comercio-industria': 'INSS (5% do salário mínimo) + R$ 1,00 de ICMS',
  servicos: 'INSS (5% do salário mínimo) + R$ 5,00 de ISS',
  'comercio-servicos': 'INSS (5% do salário mínimo) + R$ 1,00 de ICMS + R$ 5,00 de ISS',
  caminhoneiro:
    'INSS de 12% do salário mínimo + ICMS/ISS da atividade — o valor varia por tipo de carga e destino; confirme no Portal do Simples Nacional',
};

/** Valores mensais do DAS em centavos, por ano e por atividade. */
export interface DasTable {
  ano: number;
  salarioMinimoCents: number;
  valoresCents: Record<Atividade, number>;
  fonte: string;
}

export const DAS_TABLES: DasTable[] = [
  {
    ano: 2026,
    salarioMinimoCents: 162_100,
    valoresCents: {
      'comercio-industria': 8_205,
      servicos: 8_605,
      'comercio-servicos': 8_705,
      caminhoneiro: 19_552,
    },
    fonte: 'Receita Federal — salário mínimo R$ 1.621,00 (Decreto 12.797/2025); valores por atividade confirmados em Nubank, Serasa, Mercado Pago e Nith em 2026-12-07.',
  },
  {
    ano: 2025,
    salarioMinimoCents: 151_800,
    valoresCents: {
      'comercio-industria': 7_690,
      servicos: 8_090,
      'comercio-servicos': 8_190,
      caminhoneiro: 18_316,
    },
    fonte: 'Receita Federal — salário mínimo R$ 1.518,00 em 2025; INSS de 5% = R$ 75,90 + ICMS R$ 1,00 / ISS R$ 5,00.',
  },
];

/** Retorna a tabela do ano, ou a mais recente anterior a ele. */
export function dasTableForYear(ano: number): DasTable {
  const sorted = [...DAS_TABLES].sort((a, b) => b.ano - a.ano);
  return sorted.find((t) => t.ano <= ano) ?? sorted[sorted.length - 1];
}

/** Valor mensal do DAS em centavos para a atividade e o ano da competência. */
export function dasMensalCents(atividade: Atividade, ano: number): number {
  return dasTableForYear(ano).valoresCents[atividade];
}

/** Parâmetros da multa e dos juros de atraso (editáveis no app). */
export interface MultaJurosParams {
  /** Multa de mora por dia de atraso, em fração do DAS. Ex.: 0,0033 = 0,33%. */
  multaDiaria: number;
  /** Teto da multa, em fração do DAS. Ex.: 0,20 = 20%. */
  multaTeto: number;
  /**
   * Juros de mora por mês (pro-rata por dia). A regra oficial usa a Selic
   * acumulada + 1% no mês do pagamento; sem acesso à Selic diária, o app
   * usa 1% ao mês como APROXIMAÇÃO e avisa isso em tela. O valor oficial
   * só sai no Portal do Simples Nacional (PGMEI).
   */
  jurosMensal: number;
}

export const MULTA_JUROS_PADRAO: MultaJurosParams = {
  multaDiaria: 0.0033,
  multaTeto: 0.2,
  jurosMensal: 0.01,
};

/** Limites de faturamento anual do MEI em centavos, por ano. */
export interface FaturamentoLimite {
  ano: number;
  /** Limite anual do MEI. */
  limiteCents: number;
  /** Tolerância de 20%: até aqui, paga-se a diferença e segue no MEI. */
  toleranciaCents: number;
  fonte: string;
}

export const FATURAMENTO_LIMITES: FaturamentoLimite[] = [
  {
    ano: 2026,
    limiteCents: 8_100_000,
    toleranciaCents: 9_720_000,
    fonte: 'Lei Complementar 123/2006 — limite de R$ 81.000/ano; tolerância de 20% (R$ 97.200).',
  },
  {
    ano: 2027,
    limiteCents: 11_000_000,
    toleranciaCents: 13_200_000,
    fonte: 'Lei Complementar 238/2026 — limite elevado para R$ 110.000/ano a partir de 2027.',
  },
  {
    ano: 2028,
    limiteCents: 14_000_000,
    toleranciaCents: 16_800_000,
    fonte: 'Lei Complementar 238/2026 — limite elevado para R$ 140.000/ano a partir de 2028.',
  },
];

export function faturamentoLimiteForYear(ano: number): FaturamentoLimite {
  const sorted = [...FATURAMENTO_LIMITES].sort((a, b) => b.ano - a.ano);
  return sorted.find((l) => l.ano <= ano) ?? sorted[sorted.length - 1];
}

/** Dia do mês em que o DAS vence (referente à competência anterior). */
export const DIA_VENCIMENTO = 20;

/** Dia limite da DASN (declaração anual) — 31 de maio do ano seguinte. */
export const DASN_MES = 5;
export const DASN_DIA = 31;
