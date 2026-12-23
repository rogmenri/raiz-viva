import { describe, expect, it } from 'vitest';
import { addDays, diagnosisLabel, money, shortDate, startOfWeek, todayISO } from './format';

describe('fechas', () => {
  it('todayISO usa la fecha local', () => {
    expect(todayISO(new Date(2026, 10, 27, 23, 30))).toBe('2026-11-27');
  });

  it('addDays cruza fin de mes', () => {
    expect(addDays('2026-11-30', 3)).toBe('2026-12-03');
  });

  it('shortDate es corto y sin "de"', () => {
    expect(shortDate('2026-12-25')).toBe('vie 25 dic');
  });

  it('startOfWeek regresa al lunes', () => {
    expect(startOfWeek('2026-11-27')).toBe('2026-11-23'); // viernes → lunes
    expect(startOfWeek('2026-11-29')).toBe('2026-11-23'); // domingo → lunes anterior
    expect(startOfWeek('2026-11-23')).toBe('2026-11-23');
  });
});

describe('textos', () => {
  it('money da formato de pesos', () => {
    expect(money(150000)).toMatch(/1,500\.00/);
  });

  it('diagnosisLabel', () => {
    expect(diagnosisLabel('sano')).toBe('Sin problemas detectados');
    expect(diagnosisLabel('arana-roja', 'araña roja')).toBe('Posible araña roja');
    expect(diagnosisLabel('pulgon')).toBe('Posible pulgon');
  });
});
