/**
 * Regressões da auditoria quíntupla de 14/12/2026 (A69):
 * importar backup JSON (Zod + prévia + round-trip), CSV com
 * duplicata/conflito detectado, override de ano dinâmico preservando
 * os demais anos, seed relativo ao mês corrente.
 */
import { describe, expect, it } from 'vitest';
import { montarBackup, parseBackupJson, previaBackup, type BackupData } from '../backup';
import { analisarConflitosCsv, aplicarOverrideAno, parseCsvImport } from '../schemas';
import { gerarExemplo } from '../exemplo';

const backupExemplo: BackupData = montarBackup(
  [
    {
      competencia: '2026-10', valorCents: 8605, pago: 1, pagoEm: '2026-11-18',
      createdAt: 1000, updatedAt: 2000,
    },
    {
      competencia: '2026-11', valorCents: 8605, pago: 0, pagoEm: null,
      createdAt: 1000, updatedAt: 1000,
    },
  ],
  {
    id: 1, atividade: 'servicos', faturamentoAnualCents: 6_000_000,
    multaDiaria: 0.0033, multaTeto: 0.2, jurosMensal: 0.01,
    dasOverrideCents: { '2026': 8605 }, checklistFeitos: ['item-1'], updatedAt: 2000,
  },
  [{ id: 1, tipo: 'mes-registrado', detalhe: 'Competência 2026-10 registrada.', createdAt: 1000 }],
  '2026-12-14T00:00:00.000Z',
);

describe('backup JSON: importar com Zod (14/12)', () => {
  it('round-trip exportar → apagar → importar restaura tudo', () => {
    const exportado = JSON.stringify(backupExemplo, null, 2);
    // "Apagar": estado vazio não influencia a restauração.
    const resultado = parseBackupJson(exportado);
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.backup.months).toEqual(backupExemplo.months);
      expect(resultado.backup.settings).toEqual(backupExemplo.settings);
      expect(resultado.backup.history).toEqual(backupExemplo.history);
    }
  });

  it('recusa backup inválido, de outro app e com competência duplicada', () => {
    expect(parseBackupJson('não é json').ok).toBe(false);
    expect(parseBackupJson(JSON.stringify({ ...backupExemplo, app: 'outro' })).ok).toBe(false);
    expect(parseBackupJson(JSON.stringify({ ...backupExemplo, versao: 2 })).ok).toBe(false);
    const duplicado = {
      ...backupExemplo,
      months: [backupExemplo.months[0], backupExemplo.months[0]],
    };
    const r = parseBackupJson(JSON.stringify(duplicado));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros.join(' ')).toContain('duplicada');
    const valorRuim = {
      ...backupExemplo,
      months: [{ ...backupExemplo.months[0], valorCents: -5 }],
    };
    expect(parseBackupJson(JSON.stringify(valorRuim)).ok).toBe(false);
  });

  it('prévia diz o que será substituído', () => {
    const previa = previaBackup(backupExemplo, { meses: 3, historico: 9 });
    expect(previa.texto).toContain('2 meses (1 pagos)');
    expect(previa.texto).toContain('SUBSTITUI os 3 meses');
  });
});

describe('CSV: duplicata e conflito detectados (14/12)', () => {
  it('duplicata dentro do arquivo vira erro, primeira ocorrência vale', () => {
    const { rows, errors } = parseCsvImport(
      '2026-10;86,05;sim;2026-11-18\n2026-10;10,00;não;\n2026-11;86,05;não;\n',
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      competencia: '2026-10', valorCents: 8605, pago: true, pagoEm: '2026-11-18',
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]!.linha).toBe(2);
    expect(errors[0]!.motivo).toContain('duplicada');
  });

  it('conflito com mês existente (inclusive pago) é separado dos novos', () => {
    const { rows } = parseCsvImport('2026-10;10,00;não;\n2026-12;86,05;não;\n');
    const { novos, conflitos } = analisarConflitosCsv(rows, [
      { competencia: '2026-10', pago: true },
    ]);
    expect(novos.map((r) => r.competencia)).toEqual(['2026-12']);
    expect(conflitos).toHaveLength(1);
    expect(conflitos[0]!.existentePago).toBe(true);
  });
});

describe('override do DAS: ano dinâmico preservando os demais (14/12)', () => {
  it('salvar 2027 não descarta 2025/2026', () => {
    const antes = { '2025': 8090, '2026': 8605 };
    const depois = aplicarOverrideAno(antes, 2027, 9000);
    expect(depois).toEqual({ '2025': 8090, '2026': 8605, '2027': 9000 });
    expect(antes).toEqual({ '2025': 8090, '2026': 8605 }); // sem mutação
  });
});

describe('seed de exemplo relativo ao mês corrente (14/12)', () => {
  it('em dez/2026: out em atraso, nov pago, dez a vencer', () => {
    const exemplo = gerarExemplo(new Date('2026-12-14T12:00:00Z'));
    expect(exemplo.map((m) => m.competencia)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(exemplo.map((m) => m.pago)).toEqual([0, 1, 0]);
    expect(exemplo[1]!.pagoEm).toBe('2026-12-18');
  });

  it('em jan/2027 atravessa o ano sem competência inválida', () => {
    const exemplo = gerarExemplo(new Date('2027-01-10T12:00:00Z'));
    expect(exemplo.map((m) => m.competencia)).toEqual(['2026-11', '2026-12', '2027-01']);
    expect(exemplo[1]!.pagoEm).toBe('2027-01-18');
  });
});
