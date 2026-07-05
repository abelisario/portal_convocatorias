import { describe, it, expect } from 'vitest';
import Alpine from 'alpinejs';

describe('Alpine.js + API module', () => {
  it('Alpine esta disponible', () => {
    expect(Alpine).toBeDefined();
    expect(typeof Alpine.start).toBe('function');
    expect(typeof Alpine.data).toBe('function');
  });

  it('api module exports expected functions', async () => {
    const { api } = await import('../src/api');
    expect(typeof api.login).toBe('function');
    expect(typeof api.register).toBe('function');
    expect(typeof api.getProfile).toBe('function');
    expect(typeof api.updateProfile).toBe('function');
  });
});