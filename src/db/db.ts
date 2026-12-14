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
import { montarBackup, type BackupData } from '../lib/backup';
import { gerarExemplo } from '../lib/exemplo';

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
 * Exemplo para conhecer o app, RELATIVO ao mês corrente (14/12 — antes
 * era fixo em set–nov/2026 e nascia vencido/enganoso fora do período):
 * mês retrasado em atraso, mês passado pago, mês corrente a vencer.
 * Valores oficiais da atividade serviços do ano de cada competência.
 * Só carrega se o banco estiver vazio — nunca sobrescreve dado do usuário.
 */
export async function seedExampleIfEmpty(agora = new Date()): Promise<boolean> {
  const count = await db.months.count();
  if (count > 0) return false;
  const exemplo = gerarExemplo(agora);
  await db.months.bulkPut(exemplo);
  await logHistory(
    'exemplo',
    `Exemplo carregado (${exemplo[0]!.competencia} em atraso, ` +
      `${exemplo[1]!.competencia} pago, ${exemplo[2]!.competencia} a vencer).`,
  );
  return true;
}

/** Exporta todos os dados locais em JSON (backup do usuário). */
export async function exportJson(): Promise<string> {
  const months = await db.months.toArray();
  const settings = await getSettings();
  const history = await db.history.orderBy('createdAt').toArray();
  return JSON.stringify(montarBackup(months, settings, history), null, 2);
}

/** Apaga TODOS os dados locais (meses, configurações e histórico). */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.months, db.settings, db.history, async () => {
    await db.months.clear();
    await db.settings.clear();
    await db.history.clear();
  });
}

/** Contagens atuais para a prévia de importação do backup. */
export async function contarDadosAtuais(): Promise<{ meses: number; historico: number }> {
  const [meses, historico] = await Promise.all([db.months.count(), db.history.count()]);
  return { meses, historico };
}

/**
 * Importa o backup validado (lib/backup.ts) SUBSTITUINDO meses,
 * configurações e histórico numa transação só — ou entra tudo, ou nada.
 * A confirmação com prévia acontece na tela antes de chamar isto.
 */
export async function importBackup(backup: BackupData): Promise<void> {
  await db.transaction('rw', db.months, db.settings, db.history, async () => {
    await db.months.clear();
    await db.settings.clear();
    await db.history.clear();
    await db.months.bulkPut(backup.months);
    await db.settings.put(backup.settings);
    if (backup.history.length > 0) await db.history.bulkPut(backup.history);
  });
  await logHistory(
    'backup-importado',
    `Backup importado (${backup.months.length} meses, exportado em ${backup.exportadoEm.slice(0, 10)}).`,
  );
}
