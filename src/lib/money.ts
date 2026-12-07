/**
 * money.ts — dinheiro em centavos inteiros, sempre.
 *
 * Regra da casa: nenhum cálculo em reais usa `number` com casas decimais.
 * Todo valor monetário circula como centavos inteiros (`number` inteiro) e só
 * vira texto na borda (formatação). Assim 0,1 + 0,2 nunca vira
 * 0,30000000000000004 no bolso de ninguém.
 */

/** Formata centavos inteiros como moeda brasileira. Ex.: 8205 -> "R$ 82,05". */
export function formatBRL(cents: number): string {
  if (!Number.isInteger(cents)) {
    throw new TypeError('formatBRL espera centavos inteiros');
  }
  return new Intl.NumberFormat('pt-BR', {
    currency: 'BRL',
    style: 'currency',
  }).format(cents / 100);
}

/** Converte centavos inteiros em reais (apenas para exibição). */
export function centsToReais(cents: number): number {
  if (!Number.isInteger(cents)) {
    throw new TypeError('centsToReais espera centavos inteiros');
  }
  return cents / 100;
}

/**
 * Converte um texto digitado pelo usuário ("82,05", "R$ 1.234,56", "82.05")
 * em centavos inteiros. Retorna `null` quando o texto não é um valor válido.
 * Aceita no máximo 2 casas decimais; valores negativos são rejeitados.
 */
export function parseBRLToCents(input: string): number | null {
  if (typeof input !== 'string') return null;
  let text = input.trim().replace(/^\s*R\$\s*/i, '').trim();
  if (text === '') return null;
  // Só dígitos, pontos, vírgula e sinal são permitidos.
  if (!/^[+-]?[\d.,\s]+$/.test(text)) return null;
  text = text.replace(/\s+/g, '');
  const hasComma = text.includes(',');
  const hasDot = text.includes('.');
  let normalized: string;
  if (hasComma && hasDot) {
    // Formato brasileiro: ponto = milhar, vírgula = decimal.
    normalized = text.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    normalized = text.replace(',', '.');
  } else {
    normalized = text;
  }
  // No máximo 2 casas decimais.
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}
