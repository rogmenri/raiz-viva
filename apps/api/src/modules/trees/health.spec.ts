import { computeHealthStatus } from './health';

describe('computeHealthStatus', () => {
  it('es HEALTHY sin diagnósticos ni tareas vencidas', () => {
    expect(computeHealthStatus({ overdueTasks: 0 })).toBe('HEALTHY');
  });

  it('es HEALTHY si el último diagnóstico dice "sano"', () => {
    expect(
      computeHealthStatus({ latestDiagnosis: { label: 'sano', confidence: 0.9 }, overdueTasks: 1 }),
    ).toBe('HEALTHY');
  });

  it('es CHECK con un problema detectado con confianza alta', () => {
    expect(
      computeHealthStatus({
        latestDiagnosis: { label: 'arana-roja', confidence: 0.68 },
        overdueTasks: 0,
      }),
    ).toBe('CHECK');
  });

  it('es ATTENTION con un problema de confianza baja', () => {
    expect(
      computeHealthStatus({ latestDiagnosis: { label: 'pulgon', confidence: 0.3 }, overdueTasks: 0 }),
    ).toBe('ATTENTION');
  });

  it('es ATTENTION con dos o más cuidados vencidos', () => {
    expect(computeHealthStatus({ overdueTasks: 2 })).toBe('ATTENTION');
  });
});
