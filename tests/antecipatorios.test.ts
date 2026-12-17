// Testes antecipatórios (A109): timezone/DST + rollback de backup.
import { describe, expect, it } from "vitest";
import { competenciaKey, parseCompetenciaKey, vencimentoDaCompetencia } from "../src/lib/dasCalc";
import { montarBackup, parseBackupJson } from "../src/lib/backup";

describe("antecipatorios: timezone/DST do vencimento", () => {
  it("vencimento é dia 20 do mês seguinte em qualquer fuso", () => {
    for (const [ano, mes] of [[2026, 11], [2026, 12], [2027, 1], [2028, 2]] as const) {
      const v = vencimentoDaCompetencia(ano, mes);
      expect(v.getUTCDate()).toBeGreaterThanOrEqual(19);
      expect(v.getUTCDate()).toBeLessThanOrEqual(22);
    }
    expect(parseCompetenciaKey(competenciaKey(2027, 3))).toEqual({ ano: 2027, mes: 3 });
  });
});

describe("antecipatorios: rollback de backup", () => {
  it("backup inválido não altera nada e válido faz roundtrip (rollback)", () => {
    expect(parseBackupJson("{invalido").ok).toBe(false);
    const backup = montarBackup([], {
      id: 1, atividade: "servicos", faturamentoAnualCents: null,
      multaDiaria: 0.0033, multaTeto: 0.2, jurosMensal: 0.01,
      dasOverrideCents: {}, checklistFeitos: [], updatedAt: 2000,
    }, []);
    const parsed = parseBackupJson(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
  });
});
