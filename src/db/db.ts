/**
 * db.ts — persistência 100% local (Dexie / IndexedDB).
 *
 * Nenhum dado sai do aparelho: não há servidor, conta, nem sincronização.
 * O que o MEI informa (meses de DAS, faturamento, checklist) fica só no
 * navegador dele. Apagar os dados do navegador apaga tudo — por isso o app
 * tem exportação/importação de JSON (ver `exportJson`).
 *
 * Privacidade por desenho (LGPD, minimização): o app NÃO pede CNPJ, nome,
 * CPF, e-mail ou qualquer dado de identificação — só precisa da atividade,
 * das competências e do faturamento anual (opcional).
 */
import Dexie, { type Table } from 'dexie';
import { dasMensalCents, MULTA_JUROS_PADRAO, type Atividade } from '../lib/taxRules';

export interface MesDasRecord {
  competencia: string; // "AAAA-MM" — chave primária
  valorCents: number;
  pago: 0 | 1;
  pagoEm: string | null; // ISO "AAAA-MM-DD"
  createdAt: number;
  updatedAt: number;
}

export interface SettingsRecord {
  id: 1;
  atividade: Atividade;
  faturamentoAnualCents: number | null;
  multaDiaria: number;
  multaTeto: number;
  jurosMensal: number;
  /** Valores de DAS corrigidos à mão, por ano: { "2026": 8205 }. */
  dasOverrideCents: Record<string, number>;
  /** Itens do checklist de regularização já marcados. */
  checklistFeitos: string[];
  updatedAt: number;
}

export interface HistoryRecord {
  id?: number;
  tipo: string;
  detalhe: string;
  createdAt: number;
}

export class DasMeiDb extends Dexie {
  months!: Table<MesDasRecord, string>;
  settings!: Table<SettingsRecord, number>;
  history!: Table<HistoryRecord, number>;

  constructor() {
    super('das-mei');
    this.version(1).stores({
      months: 'competencia, pago, updatedAt',
      settings: 'id',
      history: '++id, createdAt',
    });
  }
}

export const db = new DasMeiDb();

export const DEFAULT_SETTINGS: Omit<SettingsRecord, 'id' | 'updatedAt'> = {
  atividade: 'servicos',
  faturamentoAnualCents: null,
  multaDiaria: MULTA_JUROS_PADRAO.multaDiaria,
  multaTeto: MULTA_JUROS_PADRAO.multaTeto,
  jurosMensal: MULTA_JUROS_PADRAO.jurosMensal,
  dasOverrideCents: {},
  checklistFeitos: [],
};

export async function getSettings(): Promise<SettingsRecord> {
  const found = await db.settings.get(1);
  if (found) return found;
  const record: SettingsRecord = { id: 1, ...DEFAULT_SETTINGS, updatedAt: Date.now() };
  await db.settings.put(record);
  return record;
}

export async function saveSettings(patch: Partial<Omit<SettingsRecord, 'id'>>): Promise<void> {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch, id: 1, updatedAt: Date.now() });
}

export async function addMonth(input: {
  competencia: string;
  valorCents: number;
  pago: boolean;
  pagoEm: string | null;
}): Promise<void> {
  const now = Date.now();
  await db.months.put({
    competencia: input.competencia,
    valorCents: input.valorCents,
    pago: input.pago ? 1 : 0,
    pagoEm: input.pago ? input.pagoEm : null,
    createdAt: now,
    updatedAt: now,
  });
}

export async function removeMonth(competencia: string): Promise<void> {
  await db.months.delete(competencia);
}

export async function markMonthPaid(competencia: string, pagoEm: string): Promise<void> {
  await db.months.update(competencia, { pago: 1, pagoEm, updatedAt: Date.now() });
}

export async function markMonthUnpaid(competencia: string): Promise<void> {
  await db.months.update(competencia, { pago: 0, pagoEm: null, updatedAt: Date.now() });
}

export async function logHistory(tipo: string, detalhe: string): Promise<void> {
  await db.history.add({ tipo, detalhe, createdAt: Date.now() });
}

/**
 * Exemplo para conhecer o app: 1 mês pago, 1 vencendo e 1 em atraso, com os
 * valores oficiais de 2026 para prestação de serviços. Só carrega se o banco
 * estiver vazio — nunca sobrescreve dado do usuário.
 */
export async function seedExampleIfEmpty(): Promise<boolean> {
  const count = await db.months.count();
  if (count > 0) return false;
  const servicos2026 = dasMensalCents('servicos', 2026);
  const now = Date.now();
  await db.months.bulkPut([
    { competencia: '2026-09', valorCents: servicos2026, pago: 0, pagoEm: null, createdAt: now, updatedAt: now },
    { competencia: '2026-10', valorCents: servicos2026, pago: 1, pagoEm: '2026-11-18', createdAt: now, updatedAt: now },
    { competencia: '2026-11', valorCents: servicos2026, pago: 0, pagoEm: null, createdAt: now, updatedAt: now },
  ]);
  await logHistory('exemplo', 'Exemplo carregado (set/2026 em atraso, out/2026 pago, nov/2026 a vencer).');
  return true;
}

/** Exporta todos os dados locais em JSON (backup do usuário). */
export async function exportJson(): Promise<string> {
  const months = await db.months.toArray();
  const settings = await getSettings();
  const history = await db.history.orderBy('createdAt').toArray();
  return JSON.stringify({ app: 'das-mei', versao: 1, exportadoEm: new Date().toISOString(), months, settings, history }, null, 2);
}

/** Apaga TODOS os dados locais (meses, configurações e histórico). */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.months, db.settings, db.history, async () => {
    await db.months.clear();
    await db.settings.clear();
    await db.history.clear();
  });
}
