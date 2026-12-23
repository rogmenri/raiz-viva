import { ChevronLeft, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { HealthStatus } from '../api/types';
import { HEALTH_LABEL } from '../lib/format';

const HEALTH_STYLE: Record<HealthStatus, { pill: string; dot: string }> = {
  HEALTHY: { pill: 'bg-healthy-bg text-healthy-fg', dot: 'bg-healthy' },
  ATTENTION: { pill: 'bg-attention-bg text-attention-fg', dot: 'bg-attention' },
  CHECK: { pill: 'bg-check-bg text-check-fg', dot: 'bg-check' },
};

/** Indicador de salud: Sano (verde), Atención (amarillo), Revisar (rojo). */
export function HealthBadge({ status, large = false }: { status: HealthStatus; large?: boolean }) {
  const s = HEALTH_STYLE[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold ${s.pill} ${
        large ? 'px-3 py-1.5 text-[13px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <span className={`size-2 rounded-full ${s.dot}`} aria-hidden="true" />
      {HEALTH_LABEL[status]}
    </span>
  );
}

/** Botón tipo chip para filtros y selección (Diagnóstico, Bitácora). */
export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
        selected
          ? 'border-moss bg-moss text-white'
          : 'border-line-strong bg-white text-ink hover:border-moss'
      }`}
    >
      {children}
    </button>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center gap-1 pr-2 text-sm font-medium text-moss no-underline"
    >
      <ChevronLeft className="size-[18px]" aria-hidden="true" />
      {children}
    </Link>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="h1 m-0">{title}</h1>
      {subtitle && <p className="m-0 text-sm text-muted">{subtitle}</p>}
    </div>
  );
}

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted" role="status">
      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  const message = error instanceof Error ? error.message : 'Algo salió mal.';
  return (
    <p role="alert" className="m-0 rounded-xl bg-check-bg px-4 py-3 text-sm text-check-fg">
      {message}
    </p>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="m-0 font-semibold">{title}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
}

/** Fila de dato en tarjetas de dos columnas (Edad, Maceta, Sustrato…). */
export function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="card flex flex-col gap-0.5 px-3.5 py-3">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-[15px] font-semibold">{value || '—'}</span>
    </div>
  );
}
