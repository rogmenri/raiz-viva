import { describe, expect, it } from 'vitest';
import { errorMessage } from './client';

describe('errorMessage', () => {
  it('usa el mensaje del backend', () => {
    expect(errorMessage(409, { message: 'Ya existe una cuenta con ese correo' })).toBe(
      'Ya existe una cuenta con ese correo',
    );
  });

  it('une los errores de validación', () => {
    expect(errorMessage(400, { message: ['email must be an email', 'name should not be empty'] })).toBe(
      'email must be an email. name should not be empty',
    );
  });

  it('da un mensaje claro cuando el servidor falla', () => {
    expect(errorMessage(500, undefined)).toMatch(/servidor/);
  });
});
