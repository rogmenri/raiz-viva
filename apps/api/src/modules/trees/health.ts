import type { HealthStatus } from '../../database/schema';

/** Etiqueta que el servicio de diagnóstico usa para una planta sin problemas. */
export const HEALTHY_LABEL = 'sano';

export interface HealthSignals {
  /** Último diagnóstico completado del árbol, si existe. */
  latestDiagnosis?: { label: string | null; confidence: number | null } | null;
  /** Tareas de cuidado vencidas y sin hacer. */
  overdueTasks: number;
}

/**
 * Indicador de salud del árbol (verde / amarillo / rojo):
 * - CHECK (rojo): el último diagnóstico encontró un problema con confianza ≥ 50 %.
 * - ATTENTION (amarillo): problema con confianza baja, o 2+ cuidados vencidos.
 * - HEALTHY (verde): en cualquier otro caso.
 */
export function computeHealthStatus({ latestDiagnosis, overdueTasks }: HealthSignals): HealthStatus {
  const problem =
    latestDiagnosis?.label != null && latestDiagnosis.label !== HEALTHY_LABEL
      ? (latestDiagnosis.confidence ?? 0)
      : null;

  if (problem !== null && problem >= 0.5) return 'CHECK';
  if (problem !== null || overdueTasks >= 2) return 'ATTENTION';
  return 'HEALTHY';
}
