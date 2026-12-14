/**
 * backup.ts — exportar/importar o backup JSON completo (auditoria 14/12).
 *
 * Antes o app só EXPORTAVA: backup sem restauração não cumpre a função
 * anunciada ("faça backup antes de trocar de celular"). Agora o mesmo
 * formato é importado com validação Zod estrita, tetos de tamanho/
 * quantidade, duplicata de competência recusada e prévia do que será
 * substituído antes da confirmação (ver Configurações).
 *
 * Funções puras (sem IndexedDB) para o round-trip
 * exportar → apagar → importar ser testável; o db.ts só persiste.
 */
import { z } from 'zod';
import { atividadeSchema, competenciaSchema, faturamentoCentsSchema, valorCentsSchema } from './schemas';
import { parseDataIso } from './format';

export const MAX_BACKUP_BYTES = 5_000_000;
export const MAX_BACKUP_MESES = 1200; // 100 anos de competências
export const MAX_BACKUP_HISTORY = 10_000;

const timestampSchema = z.number().int().min(0).max(4_102_444_800_000); // até 2100

const mesRecordSchema = z.object({
  competencia: competenciaSchema,
  valorCents: valorCentsSchema,
  pago: z.union([z.literal(0), z.literal(1)]),
  pagoEm: z
    .string()
    .refine((v) => parseDataIso(v) !== null, 'Data de pagamento inválida.')
    .nullable(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

const settingsRecordSchema = z.object({
  id: z.literal(1),
  atividade: atividadeSchema,
  faturamentoAnualCents: faturamentoCentsSchema.nullable(),
  multaDiaria: z.number().finite().positive().max(0.05),
  multaTeto: z.number().finite().positive().max(1),
  jurosMensal: z.number().finite().min(0).max(0.2),
  dasOverrideCents: z.record(
    z.string().regex(/^\d{4}$/, 'Ano do override inválido.'),
    valorCentsSchema,
  ),
  checklistFeitos: z.array(z.string().max(80)).max(200),
  updatedAt: timestampSchema,
});

const historyRecordSchema = z.object({
  id: z.number().int().positive().optional(),
  tipo: z.string().min(1).max(60),
  detalhe: z.string().max(500),
  createdAt: timestampSchema,
});

export const backupSchema = z
  .object({
    app: z.literal('das-mei'),
    versao: z.literal(1),
    exportadoEm: z.string().max(40),
    months: z.array(mesRecordSchema).max(MAX_BACKUP_MESES),
    settings: settingsRecordSchema,
    history: z.array(historyRecordSchema).max(MAX_BACKUP_HISTORY),
  })
  .superRefine((backup, ctx) => {
    const vistas = new Set<string>();
    for (const mes of backup.months) {
      if (vistas.has(mes.competencia)) {
        ctx.addIssue({
          code: 'custom',
          message: `Competência duplicada no backup: ${mes.competencia}.`,
        });
        return;
      }
      vistas.add(mes.competencia);
    }
  });

export type BackupData = z.infer<typeof backupSchema>;
export type BackupMes = BackupData['months'][number];
export type BackupSettings = BackupData['settings'];
export type BackupHistory = BackupData['history'][number];

export function montarBackup(
  months: BackupMes[],
  settings: BackupSettings,
  history: BackupHistory[],
  exportadoEm = new Date().toISOString(),
): BackupData {
  return { app: 'das-mei', versao: 1, exportadoEm, months, settings, history };
}

export type ParseBackupResult =
  | { ok: true; backup: BackupData }
  | { ok: false; erros: string[] };

/** Valida o texto do arquivo de backup. Nunca lança: erro vira lista. */
export function parseBackupJson(text: string): ParseBackupResult {
  if (text.length > MAX_BACKUP_BYTES) {
    return { ok: false, erros: ['Arquivo de backup muito grande (máximo 5 MB).'] };
  }
  let bruto: unknown;
  try {
    bruto = JSON.parse(text);
  } catch {
    return { ok: false, erros: ['O arquivo não é um JSON válido.'] };
  }
  const parsed = backupSchema.safeParse(bruto);
  if (!parsed.success) {
    return {
      ok: false,
      erros: parsed.error.issues.slice(0, 10).map((i) => {
        const caminho = i.path.join('.');
        return caminho ? `${caminho}: ${i.message}` : i.message;
      }),
    };
  }
  return { ok: true, backup: parsed.data };
}

/** Prévia do que a importação substitui (para a confirmação na tela). */
export function previaBackup(
  backup: BackupData,
  atual: { meses: number; historico: number },
): { texto: string; mesesNovos: number; mesesSubstituidos: number } {
  const pagos = backup.months.filter((m) => m.pago === 1).length;
  return {
    mesesNovos: backup.months.length,
    mesesSubstituidos: atual.meses,
    texto:
      `Backup de ${backup.exportadoEm.slice(0, 10)}: ${backup.months.length} ` +
      `${backup.months.length === 1 ? 'mês' : 'meses'} (${pagos} pagos), ` +
      `configurações e ${backup.history.length} registros de histórico. ` +
      `Isso SUBSTITUI os ${atual.meses} meses e ${atual.historico} registros ` +
      'de histórico atuais deste aparelho.',
  };
}
