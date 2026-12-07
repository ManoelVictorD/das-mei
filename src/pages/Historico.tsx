/**
 * Historico.tsx — o registro local de tudo o que aconteceu no app
 * (meses registrados, pagamentos marcados, importações, configurações).
 * Só existe no aparelho do usuário.
 */
import type { HistoryRecord } from '../db/db';
import { Card, SectionTitle } from '../components/ui';

export function Historico({ registros }: { registros: HistoryRecord[] }) {
  const ordenados = [...registros].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <Card>
      <SectionTitle sub="Tudo o que você fez no app, em ordem — só no seu aparelho, nada vai para servidor nenhum.">
        Histórico local
      </SectionTitle>
      {ordenados.length === 0 ? (
        <p className="rounded-xl bg-pine-50 px-4 py-6 text-center text-sm text-ink-500">
          Nada registrado ainda. Registre um mês, marque um pagamento ou importe um CSV — tudo
          aparece aqui.
        </p>
      ) : (
        <ol className="space-y-2">
          {ordenados.map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-pine-50 px-4 py-3">
              <span className="text-sm text-ink-700">{r.detalhe}</span>
              <time className="text-xs font-bold text-ink-400" dateTime={new Date(r.createdAt).toISOString()}>
                {new Date(r.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </time>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
