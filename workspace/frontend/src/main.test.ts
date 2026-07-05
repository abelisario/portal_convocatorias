import { describe, it, expect } from 'vitest';
import Alpine from 'alpinejs';

describe('Alpine.js bootstrap', () => {
  it('Alpine esta disponible como modulo', () => {
    expect(Alpine).toBeDefined();
    expect(typeof Alpine.start).toBe('function');
    expect(typeof Alpine.data).toBe('function');
  });

  it('Alpine.data registra un componente correctamente', () => {
    const testData = () => ({ value: 'test' });
    Alpine.data('testComponent', testData);
    expect(typeof Alpine.data).toBe('function');
    // Verificar que no lanza error
    expect(() => Alpine.data('testComponent', testData)).not.toThrow();
  });
});
