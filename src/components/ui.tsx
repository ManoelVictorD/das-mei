/**
 * ui.tsx — design system mínimo do DAS do MEI em dia.
 * Cartões brancos sobre verde-claro, esmeralda como cor de ação, âmbar como
 * alerta. Tipografia: Montserrat ExtraBold nos títulos, Inter no corpo.
 */
import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`card-3d rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </section>
  );
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled = false,
  className = '',
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const styles = {
    primary: 'bg-pine-800 text-white hover:bg-pine-700 focus-visible:ring-pine-800',
    secondary: 'bg-honey-500 text-pine-950 hover:bg-honey-600 hover:text-white focus-visible:ring-honey-500',
    ghost: 'bg-transparent text-pine-800 hover:bg-pine-100 focus-visible:ring-pine-800',
    danger: 'bg-danger-600 text-white hover:bg-red-700 focus-visible:ring-danger-600',
  } as const;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-ink-900">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-ink-400">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-slate-400 focus:border-pine-700 focus:outline-none focus:ring-2 focus:ring-pine-700/30';

export function Stat({
  label,
  value,
  sub,
  tone = 'default',
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'default' | 'ok' | 'warn' | 'bad';
}) {
  const tones = {
    default: 'text-ink-900',
    ok: 'text-pine-700',
    warn: 'text-honey-600',
    bad: 'text-danger-600',
  } as const;
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-ink-400">{label}</p>
      <p className={`font-display text-2xl font-extrabold ${tones[tone]}`}>{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-ink-500">{sub}</p> : null}
    </div>
  );
}

export type BadgeTone = 'ok' | 'warn' | 'bad' | 'info' | 'neutral';

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  const styles: Record<BadgeTone, string> = {
    ok: 'bg-emerald-100 text-emerald-900',
    warn: 'bg-honey-100 text-amber-800',
    bad: 'bg-danger-100 text-red-800',
    info: 'bg-sky-100 text-sky-900',
    neutral: 'bg-slate-100 text-slate-700',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-lg font-extrabold uppercase tracking-tight text-ink-900">{children}</h2>
      {sub ? <p className="mt-1 text-sm text-ink-500">{sub}</p> : null}
    </div>
  );
}

/** Aviso honesto, sempre visível onde há estimativa ou limite do app. */
export function HonestNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-honey-500/40 bg-honey-100/60 px-4 py-3 text-xs leading-relaxed text-amber-900">
      {children}
    </p>
  );
}

/** Estados de interface (A95): carregando, vazio e erro reais, com
 * semântica acessível — usados pelo App, pela tabela de meses e pelas
 * configurações; testados em tests/estados-ui.test.tsx. */
export function EstadoCarregando({ children = 'Carregando…' }: { children?: ReactNode }) {
  return (
    <p
      role="status"
      aria-busy="true"
      className="rounded-xl bg-white px-4 py-6 text-center text-sm text-ink-500"
    >
      <span
        aria-hidden="true"
        className="mr-2 inline-block h-3 w-3 animate-pulse rounded-full bg-pine-600 align-middle motion-reduce:animate-none"
      />
      {children}
    </p>
  );
}

export function EstadoVazio({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-pine-50 px-4 py-6 text-center text-sm text-ink-500">{children}</p>
  );
}

export function EstadoErro({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-danger-100 px-4 py-3 text-sm font-bold text-red-800">
      {children}
    </p>
  );
}
