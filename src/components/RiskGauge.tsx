/**
 * RiskGauge.tsx — o medidor de risco de exclusão do Simples Nacional.
 *
 * Um semicírculo interativo: o arco muda de cor por faixa (verde → âmbar →
 * laranja → vermelho) e o ponteiro anima até o score. É o coração visual do
 * painel: o MEI vê o risco num relance, sem ler tabela nenhuma.
 */
import { NIVEL_RISCO_DESCRICAO, NIVEL_RISCO_LABEL, type NivelRisco } from '../lib/dasCalc';

const CX = 100;
const CY = 100;
const R = 78;

function polar(angleDeg: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: CX + R * Math.cos(a), y: CY - R * Math.sin(a) };
}

function arcPath(fromDeg: number, toDeg: number, radius: number): string {
  const start = polar(fromDeg);
  const end = polar(toDeg);
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
}

const FAIXAS: { de: number; ate: number; cor: string; rotulo: string }[] = [
  { de: 0, ate: 25, cor: '#059669', rotulo: 'Em dia' },
  { de: 25, ate: 50, cor: '#F59E0B', rotulo: 'Atenção' },
  { de: 50, ate: 75, cor: '#EA580C', rotulo: 'Alto' },
  { de: 75, ate: 100, cor: '#DC2626', rotulo: 'Crítico' },
];

function corDoScore(score: number): string {
  return FAIXAS.find((f) => score < f.ate || f.ate === 100)?.cor ?? '#059669';
}

export function RiskGauge({ score, nivel, motivos }: { score: number; nivel: NivelRisco; motivos: string[] }) {
  const clamped = Math.min(100, Math.max(0, score));
  // Ângulo do score no semicírculo: 180° (esquerda) = 0, 0° (direita) = 100.
  const angulo = 180 - (clamped / 100) * 180;
  // O ponteiro é desenhado apontando para cima (90°) e gira até o ângulo.
  const rotacao = 90 - angulo;
  const cor = corDoScore(score);
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 200 118"
        className="w-full max-w-[320px]"
        role="img"
        aria-label={`Medidor de risco: ${score} de 100 — ${NIVEL_RISCO_LABEL[nivel]}`}
      >
        {/* Trilha de fundo */}
        <path d={arcPath(180, 0, R)} fill="none" stroke="#E2E8F0" strokeWidth="14" strokeLinecap="round" />
        {/* Faixas coloridas */}
        {FAIXAS.map((f) => (
          <path
            key={f.rotulo}
            d={arcPath(180 - (f.de / 100) * 180, 180 - (f.ate / 100) * 180, R)}
            fill="none"
            stroke={f.cor}
            strokeWidth="14"
            strokeLinecap="butt"
            opacity={clamped >= f.de ? 1 : 0.25}
          />
        ))}
        {/* Ponteiro (anima por rotação em torno do pivô) */}
        <g className="gauge-needle" style={{ transform: `rotate(${rotacao}deg)` }}>
          <line x1={CX} y1={CY} x2={CX} y2={CY - 66} stroke="#052E22" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx={CX} cy={CY} r="8" fill="#052E22" />
        <circle cx={CX} cy={CY} r="3" fill="#ECFDF5" />
        {/* Score dentro do arco, acima do pivô */}
        <text x={CX} y="66" textAnchor="middle" fontSize="26" fontWeight="800" fill="#052E22" fontFamily="Montserrat, sans-serif">
          {score}
        </text>
        <text x={CX} y="82" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
          de 100
        </text>
      </svg>
      <p
        className="font-display -mt-1 text-center text-xl font-extrabold uppercase tracking-tight"
        style={{ color: cor }}
      >
        {NIVEL_RISCO_LABEL[nivel]}
      </p>
      <p className="mt-1 max-w-md text-center text-sm text-ink-500">{NIVEL_RISCO_DESCRICAO[nivel]}</p>
      <ul className="mt-3 w-full max-w-md space-y-1.5">
        {motivos.map((m) => (
          <li key={m} className="flex gap-2 text-sm text-ink-700">
            <span
              aria-hidden="true"
              className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full"
              style={{ background: cor }}
            />
            {m}
          </li>
        ))}
      </ul>
    </div>
  );
}
